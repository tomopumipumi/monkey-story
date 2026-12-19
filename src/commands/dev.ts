import type { ChildProcess } from "node:child_process";
import path from "node:path";
import chokidar from "chokidar";
import {
	type CliOverrides,
	type ResolvedConfig,
	resolveConfig,
} from "../config";
import { buildStoryTree, scanStoryFiles, writeGeneratedFiles } from "../core";
import {
	compileStories,
	createSimulatorController,
	ensureDeveloperKey,
	launchInSimulator,
	resolveSdkBin,
	type SimulatorController,
	terminateProcessTree,
} from "../garmin";

export interface DevCommandOptions extends CliOverrides {
	readonly cwd?: string;
}

interface DevContext {
	readonly cwd: string;
	readonly config: ResolvedConfig;
	readonly sdkBin: string | undefined;
	readonly developerKey: string;
	readonly prgPath: string;
	readonly simulator: SimulatorController;
}

const isStoryOrManifestChange = (
	cwd: string,
	manifestPath: string,
	junglePaths: readonly string[],
	changedPath: string,
): boolean => {
	const rel = path.relative(cwd, changedPath).replace(/\\/g, "/");
	const resolved = path.resolve(changedPath);
	const watchedJungles = (
		junglePaths.length > 0 ? junglePaths : ["monkey.jungle"]
	).map((p) => path.resolve(cwd, p));

	return (
		/\.stories\.mc$/i.test(rel) ||
		resolved === path.resolve(cwd, manifestPath) ||
		watchedJungles.includes(resolved)
	);
};

const isIgnoredWatchPath = (outDirAbs: string, targetPath: string): boolean =>
	targetPath.startsWith(outDirAbs) ||
	targetPath.includes(`${path.sep}node_modules${path.sep}`) ||
	targetPath.includes(`${path.sep}bin${path.sep}`);

const generateArtifacts = async (config: ResolvedConfig): Promise<string> => {
	const files = await scanStoryFiles(config);
	const tree = buildStoryTree(files, {
		autoTitle: config.autoTitle,
		collapseSingleChildFolders: config.collapseSingleChildFolders,
	});
	const generated = writeGeneratedFiles(config, tree);
	console.log(
		`[monkey-story] Generated registry (${files.length} story file(s))`,
	);
	return generated.junglePath;
};

const createPipelineRunner = (ctx: DevContext) => {
	const state: {
		junglePath: string;
		activeApp: ChildProcess | null;
		running: boolean;
		pendingRebuild: boolean;
		pendingRegenerate: boolean;
	} = {
		junglePath: "",
		activeApp: null,
		running: false,
		pendingRebuild: false,
		pendingRegenerate: false,
	};

	const killActiveApp = async (): Promise<void> => {
		const proc = state.activeApp;
		if (proc) {
			state.activeApp = null;
			await terminateProcessTree(proc);
		}
	};

	const execute = async (regenerate: boolean): Promise<void> => {
		if (state.running) {
			state.pendingRebuild = true;
			state.pendingRegenerate = state.pendingRegenerate || regenerate;
			return;
		}

		state.running = true;
		try {
			const start = Date.now();

			if (regenerate || !state.junglePath) {
				state.junglePath = await generateArtifacts(ctx.config);
			}

			console.log(`[monkey-story] Compiling for "${ctx.config.device}"...`);
			await compileStories({
				sdkBin: ctx.sdkBin,
				device: ctx.config.device,
				developerKey: ctx.developerKey,
				junglePath: state.junglePath,
				outputPath: ctx.prgPath,
				typecheckLevel: ctx.config.typecheckLevel,
				onLog: (msg) => console.log(msg),
			});

			await ctx.simulator.ensureRunning(ctx.sdkBin);
			await killActiveApp();

			const elapsed = ((Date.now() - start) / 1000).toFixed(2);
			console.log(
				`[monkey-story] Ready in ${elapsed}s -> launching on "${ctx.config.device}"`,
			);

			state.activeApp = launchInSimulator({
				sdkBin: ctx.sdkBin,
				prgPath: ctx.prgPath,
				device: ctx.config.device,
				onLog: (line) => console.log(`[sim] ${line}`),
			});
		} catch (err) {
			console.error(err instanceof Error ? err.message : err);
			console.log("[monkey-story] Waiting for file changes...");
		} finally {
			state.running = false;
			if (state.pendingRebuild) {
				const nextRegen = state.pendingRegenerate;
				state.pendingRebuild = false;
				state.pendingRegenerate = false;
				void execute(nextRegen);
			}
		}
	};

	return { execute, killActiveApp };
};

export const runDev = async (
	options: DevCommandOptions = {},
): Promise<void> => {
	const cwd = options.cwd ?? process.cwd();
	const config = resolveConfig(cwd, {
		device: options.device,
		developerKey: options.developerKey,
		typecheckLevel: options.typecheckLevel,
	});

	const outDirAbs = path.resolve(cwd, config.outDir);
	const { keyPath, generated: isNewKey } = ensureDeveloperKey(
		config.developerKey,
		outDirAbs,
	);
	if (isNewKey) {
		console.log(`[monkey-story] Generated ephemeral signing key -> ${keyPath}`);
	}

	const simulator = createSimulatorController();
	const runner = createPipelineRunner({
		cwd,
		config,
		sdkBin: resolveSdkBin(),
		developerKey: keyPath,
		prgPath: path.join(outDirAbs, "bin", `monkey-story-${config.device}.prg`),
		simulator,
	});

	await runner.execute(true);

	const watchedJungles =
		config.junglePaths.length > 0 ? config.junglePaths : ["monkey.jungle"];

	const watchTargets = [
		...config.sourcePaths.map((p) => path.resolve(cwd, p)),
		...config.resourcePaths.map((p) => path.resolve(cwd, p)),
		path.resolve(cwd, config.manifestPath),
		...watchedJungles.map((p) => path.resolve(cwd, p)),
	];

	const watcher = chokidar.watch(watchTargets, {
		ignoreInitial: true,
		ignored: (targetPath) => isIgnoredWatchPath(outDirAbs, targetPath),
	});

	const debounce = {
		timer: null as NodeJS.Timeout | null,
		needsRegen: false,
	};

	const scheduleRebuild = (event: string, changedPath: string): void => {
		const rel = path.relative(cwd, changedPath).replace(/\\/g, "/");
		console.log(`[monkey-story] ${event}: ${rel}`);

		debounce.needsRegen =
			debounce.needsRegen ||
			isStoryOrManifestChange(
				cwd,
				config.manifestPath,
				config.junglePaths,
				changedPath,
			);

		if (debounce.timer) clearTimeout(debounce.timer);
		debounce.timer = setTimeout(() => {
			const regen = debounce.needsRegen;
			debounce.needsRegen = false;
			void runner.execute(regen);
		}, 250);
	};

	watcher
		.on("add", (p) => scheduleRebuild("added", p))
		.on("change", (p) => scheduleRebuild("changed", p))
		.on("unlink", (p) => scheduleRebuild("removed", p));

	console.log("[monkey-story] Watching for changes... (Press Ctrl+C to stop)");

	const shutdown = async (): Promise<void> => {
		console.log("\n[monkey-story] Shutting down...");
		if (debounce.timer) clearTimeout(debounce.timer);
		await watcher.close();
		await runner.killActiveApp();
		await simulator.stopIfSpawned();
		process.exit(0);
	};

	process.once("SIGINT", () => void shutdown());
	process.once("SIGTERM", () => void shutdown());
};
