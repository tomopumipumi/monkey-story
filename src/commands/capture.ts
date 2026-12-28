import fs from "node:fs";
import path from "node:path";
import {
	type CaptureDisplayMode,
	type ResolvedConfig,
	resolveConfig,
	type TypecheckLevel,
} from "../config";
import {
	ANNOTATIONS_FILENAME,
	buildStorySourceIndex,
	buildStoryTree,
	type CaptureReportData,
	extractManifestDevices,
	type FolderSourceEntry,
	runAllDeviceCaptures,
	type StoryTreeNode,
	scanStoryFiles,
	writeCaptureReport,
	writeGeneratedFiles,
} from "../core";
import { ensureDeveloperKey, resolveSdkBin } from "../garmin";
import { openInBrowser, serveDirectory } from "../utils";

export interface CaptureCommandOptions {
	readonly devices?: readonly string[];
	readonly delayMs?: number;
	readonly settleMs?: number;
	readonly timeoutMs?: number;
	readonly reportDir?: string;
	readonly developerKeyPath?: string;
	readonly sdkBinDir?: string;
	readonly captureCommand?: string;
	readonly noStartSimulator?: boolean;
	readonly open?: boolean;
	readonly serve?: boolean;
	readonly port?: number;
	readonly display?: CaptureDisplayMode;
	readonly includeSource?: boolean;
	readonly keepAnnotations?: boolean;
}

export interface RunCaptureCliOptions {
	readonly cwd?: string;
	readonly devices?: readonly string[];
	readonly developerKey?: string;
	readonly typecheckLevel?: TypecheckLevel;
	readonly out?: string;
	readonly delayMs?: number;
	readonly settleMs?: number;
	readonly timeoutMs?: number;
	readonly sdkBinDir?: string;
	readonly captureCommand?: string;
	readonly noStartSimulator?: boolean;
	readonly open?: boolean;
	readonly serve?: boolean;
	readonly port?: number;
	readonly display?: CaptureDisplayMode;
	readonly includeSource?: boolean;
	readonly keepAnnotations?: boolean;
}

export interface CaptureCommandResult {
	readonly htmlPath: string;
	readonly reportData: CaptureReportData;
	readonly hasFailures: boolean;
}

const hasStoryModules = (node: StoryTreeNode): boolean =>
	node.modules.length > 0 || node.children.some(hasStoryModules);

const parseDeviceFilter = (
	rawValues: readonly string[] | undefined,
): readonly string[] => {
	if (!rawValues || rawValues.length === 0) return [];
	const seen = new Set<string>();
	const list: string[] = [];

	for (const raw of rawValues) {
		for (const part of raw.split(",")) {
			const id = part.trim();
			if (id && !seen.has(id)) {
				seen.add(id);
				list.push(id);
			}
		}
	}
	return list;
};

const readManifestDevicesOptional = (
	manifestPath: string,
): readonly string[] => {
	if (!fs.existsSync(manifestPath)) {
		throw new Error(
			`[monkey-story] manifest.xml not found at "${manifestPath}".`,
		);
	}
	return extractManifestDevices(fs.readFileSync(manifestPath, "utf-8"));
};

const resolveTargetDevices = (
	manifestDevices: readonly string[],
	requested: readonly string[],
	configDevices?: readonly string[],
): readonly string[] => {
	if (requested.length > 0) return requested;
	if (configDevices && configDevices.length > 0) return configDevices;
	if (manifestDevices.length === 0) {
		throw new Error(
			`[monkey-story] No <iq:product id="..."> entries found in manifest.xml. Specify --devices or "capture.devices" in monkey-story.config.json.`,
		);
	}
	return manifestDevices;
};

const printSummary = (data: CaptureReportData, htmlPath: string): void => {
	const okCount = data.devices.filter((d) => d.status === "ok").length;
	const failCount = data.devices.length - okCount;
	const skippedCount = data.devices.reduce(
		(sum, d) => sum + Object.keys(d.skipped ?? {}).length,
		0,
	);
	const storyErrorCount = data.devices.reduce(
		(sum, d) => sum + Object.keys(d.errors ?? {}).length,
		0,
	);

	console.log("");
	console.log("[monkey-story] Capture complete:");
	console.log(`  Stories : ${data.stories.length}`);
	console.log(
		`  Devices : ${okCount} ok / ${failCount} failed (total ${data.devices.length})`,
	);
	if (skippedCount > 0) {
		console.log(`  Skipped : ${skippedCount}`);
	}
	if (storyErrorCount > 0) {
		console.log(`  Errors  : ${storyErrorCount}`);
	}
	console.log(`  Report  : ${htmlPath}`);
};

const collectFolderSourcesFromTree = (
	node: StoryTreeNode,
	out: FolderSourceEntry[] = [],
): FolderSourceEntry[] => {
	for (const mod of node.modules) {
		out.push({
			folderPath: node.path,
			filePath: mod.relativePath,
		});
	}

	for (const child of node.children) {
		collectFolderSourcesFromTree(child, out);
	}

	return out;
};

export const runCaptureCommand = async (
	config: ResolvedConfig,
	root: StoryTreeNode,
	options: CaptureCommandOptions = {},
): Promise<CaptureCommandResult> => {
	if (!hasStoryModules(root)) {
		throw new Error(
			`[monkey-story] No *.stories.mc files found in "${config.cwd}".`,
		);
	}

	const outDir = path.resolve(config.cwd, config.outDir);
	const { keyPath: developerKeyPath, generated: isNewKey } = ensureDeveloperKey(
		options.developerKeyPath ?? config.developerKey,
		outDir,
	);
	if (isNewKey) {
		console.log(
			`[monkey-story] Generated ephemeral signing key -> ${developerKeyPath}`,
		);
	}

	const manifestPath = path.resolve(config.cwd, config.manifestPath);
	const manifestDevices = readManifestDevicesOptional(manifestPath);
	const requestedDevices = parseDeviceFilter(options.devices);
	const targetDevices = resolveTargetDevices(
		manifestDevices,
		requestedDevices,
		config.capture.devices,
	);

	const settleMs = options.settleMs ?? config.capture.settleMs;
	const delayMs = options.delayMs ?? config.capture.delayMs;
	const timeoutMs = options.timeoutMs ?? config.capture.timeoutMs;
	const stepStallTimeoutMs = Math.max(30_000, settleMs + delayMs + 25_000);

	const generated = writeGeneratedFiles(
		config,
		root,
		undefined,
		{
			enabled: true,
			settleMs,
			captureDelayMs: delayMs,
		},
		targetDevices,
	);

	const resolvedReportDir = options.reportDir ?? config.capture.reportDir;
	const reportDir = resolvedReportDir
		? path.resolve(config.cwd, resolvedReportDir)
		: path.join(outDir, "report");

	console.log(
		`[monkey-story] Starting capture for ${targetDevices.length} device(s): ${targetDevices.join(", ")}`,
	);

	const displayMode = options.display ?? config.capture.display;

	const includeSource = options.includeSource ?? config.capture.includeSource;
	const storySources = includeSource
		? buildStorySourceIndex(config.cwd, collectFolderSourcesFromTree(root))
		: undefined;

	const reportData = await runAllDeviceCaptures({
		devices: targetDevices,
		junglePath: generated.junglePath,
		developerKeyPath,
		outDir,
		reportDir,
		projectName: path.basename(config.cwd),
		sdkBinDir: resolveSdkBin(options.sdkBinDir),
		typecheckLevel: config.typecheckLevel,
		autoStartSimulator: !options.noStartSimulator,
		displayMode,
		deviceTimeoutMs: timeoutMs,
		stepStallTimeoutMs,
		captureCommand: options.captureCommand,
		storySources,
		onProgress: (msg) => console.log(msg),
	});

	const keepAnnotations =
		options.keepAnnotations ?? config.capture.keepAnnotations;
	const annotationsPath = path.join(reportDir, ANNOTATIONS_FILENAME);
	const hadAnnotations = fs.existsSync(annotationsPath);

	const htmlPath = writeCaptureReport(reportDir, reportData, {
		keepAnnotations,
	});
	if (hadAnnotations) {
		console.log(
			keepAnnotations
				? `[monkey-story] Preserved existing ${ANNOTATIONS_FILENAME} (--keep-annotations).`
				: `[monkey-story] Removed stale ${ANNOTATIONS_FILENAME} (use --keep-annotations to preserve).`,
		);
	}
	printSummary(reportData, htmlPath);

	const shouldServe = options.serve === true || options.port !== undefined;
	if (shouldServe) {
		const server = await serveDirectory(reportDir, {
			port: options.port,
			fallbackToRandomPort: options.port === undefined,
		});
		console.log(`[monkey-story] Report server running at ${server.url}`);
		console.log("[monkey-story] Press Ctrl+C to stop.");

		if (options.open) {
			await openInBrowser(server.url);
		}

		await server.waitUntilClosed();
	} else if (options.open) {
		await openInBrowser(htmlPath);
	}

	const hasFailures = reportData.devices.some((d) => d.status !== "ok");
	return { htmlPath, reportData, hasFailures };
};

export const runCapture = async (
	cliOptions: RunCaptureCliOptions = {},
): Promise<CaptureCommandResult> => {
	const cwd = cliOptions.cwd ?? process.cwd();
	const config = resolveConfig(cwd, {
		developerKey: cliOptions.developerKey,
		typecheckLevel: cliOptions.typecheckLevel,
	});

	const files = await scanStoryFiles(config);
	if (files.length === 0) {
		throw new Error("[monkey-story] No *.stories.mc files found.");
	}

	const tree = buildStoryTree(files, {
		autoTitle: config.autoTitle,
		collapseSingleChildFolders: config.collapseSingleChildFolders,
	});

	return runCaptureCommand(config, tree, {
		devices: cliOptions.devices,
		developerKeyPath: cliOptions.developerKey,
		reportDir: cliOptions.out,
		delayMs: cliOptions.delayMs,
		settleMs: cliOptions.settleMs,
		timeoutMs: cliOptions.timeoutMs,
		sdkBinDir: cliOptions.sdkBinDir,
		captureCommand: cliOptions.captureCommand,
		noStartSimulator: cliOptions.noStartSimulator,
		open: cliOptions.open,
		serve: cliOptions.serve,
		port: cliOptions.port,
		display: cliOptions.display,
		includeSource: cliOptions.includeSource,
		keepAnnotations: cliOptions.keepAnnotations,
	});
};
