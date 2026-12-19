import { type CliOverrides, resolveConfig } from "../config";
import {
	buildStoryTree,
	type GenerateResult,
	type StoryTreeNode,
	scanStoryFiles,
	writeGeneratedFiles,
} from "../core";

export interface GenerateCommandOptions extends CliOverrides {
	readonly cwd?: string;
}

const formatTree = (node: StoryTreeNode, indent = ""): readonly string[] => {
	const mods = node.modules.map((m) => m.moduleName).join(", ");
	const suffix = mods ? ` [${mods}]` : "";
	const childLines = node.children.flatMap((child) =>
		formatTree(child, `${indent}  `),
	);
	return [`${indent}${node.label}${suffix}`, ...childLines];
};

export const runGenerate = async (
	options: GenerateCommandOptions = {},
): Promise<GenerateResult> => {
	const cwd = options.cwd ?? process.cwd();
	const config = resolveConfig(cwd, {
		device: options.device,
		developerKey: options.developerKey,
		typecheckLevel: options.typecheckLevel,
	});
	const files = await scanStoryFiles(config);
	const tree = buildStoryTree(files, {
		autoTitle: config.autoTitle,
		collapseSingleChildFolders: config.collapseSingleChildFolders,
	});
	const out = writeGeneratedFiles(config, tree);

	console.log(
		[
			`[monkey-story] Found ${files.length} story file(s):`,
			...formatTree(tree, "  "),
			`[monkey-story] Generated -> ${out.generatedDir}`,
		].join("\n"),
	);

	return out;
};
