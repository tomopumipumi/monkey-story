import path from "node:path";
import { type CliOverrides, resolveConfig } from "../config";
import { buildStoryTree, scanStoryFiles, writeGeneratedFiles } from "../core";
import { compileStories, ensureDeveloperKey, resolveSdkBin } from "../garmin";

export interface BuildCommandOptions extends CliOverrides {
	readonly cwd?: string;
	readonly out?: string;
}

const resolveOutputPath = (
	cwd: string,
	device: string,
	out?: string,
): string =>
	out
		? path.resolve(cwd, out)
		: path.resolve(cwd, "monkey-story-dist", `monkey-story-${device}.prg`);

export const runBuild = async (
	options: BuildCommandOptions = {},
): Promise<string> => {
	const cwd = options.cwd ?? process.cwd();
	const config = resolveConfig(cwd, {
		device: options.device,
		developerKey: options.developerKey,
		typecheckLevel: options.typecheckLevel,
	});

	const files = await scanStoryFiles(config);
	if (files.length === 0) {
		throw new Error("[monkey-story] No *.stories.mc files found.");
	}

	const tree = buildStoryTree(files, {
		autoTitle: config.autoTitle,
		collapseSingleChildFolders: config.collapseSingleChildFolders,
	});
	const generated = writeGeneratedFiles(config, tree);

	const outDirFullPath = path.resolve(cwd, config.outDir);
	const { keyPath, generated: isNewKey } = ensureDeveloperKey(
		config.developerKey,
		outDirFullPath,
	);
	if (isNewKey) {
		console.log(`[monkey-story] Generated ephemeral signing key -> ${keyPath}`);
	}

	const outputPath = resolveOutputPath(cwd, config.device, options.out);
	console.log(
		`[monkey-story] Building for "${config.device}" (${files.length} story file(s))...`,
	);

	const start = Date.now();
	await compileStories({
		sdkBin: resolveSdkBin(),
		device: config.device,
		developerKey: keyPath,
		junglePath: generated.junglePath,
		outputPath,
		typecheckLevel: config.typecheckLevel,
		onLog: (msg) => console.log(msg),
	});

	const elapsed = ((Date.now() - start) / 1000).toFixed(2);
	console.log(`[monkey-story] Built in ${elapsed}s -> ${outputPath}`);
	console.log(
		`[monkey-story] Sideload: copy "${path.basename(outputPath)}" to your Garmin watch's GARMIN/APPS/ folder.`,
	);

	return outputPath;
};
