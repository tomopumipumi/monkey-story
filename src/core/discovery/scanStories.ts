import fs from "node:fs";
import path from "node:path";
import { glob } from "tinyglobby";
import type { ResolvedConfig, StoryDirectoryConfig } from "../../config";
import { parseStoryFileContent } from "./parseStory";
import type { ScannedStoryFile } from "./types";

const dedupeByFilePath = (
	files: readonly ScannedStoryFile[],
): ScannedStoryFile[] =>
	files.filter(
		(file, index, self) =>
			self.findIndex((other) => other.filePath === file.filePath) === index,
	);

const readStoryFile = (
	cwd: string,
	entry: StoryDirectoryConfig,
	filePath: string,
): ScannedStoryFile => {
	const normalizedAbs = path.resolve(filePath);
	const code = fs.readFileSync(normalizedAbs, "utf-8");
	const { moduleName, explicitTitle, storyNames, hasGetMeta } =
		parseStoryFileContent(code, normalizedAbs);

	return {
		filePath: normalizedAbs,
		relativePath: path.relative(cwd, normalizedAbs).replace(/\\/g, "/"),
		moduleName,
		explicitTitle,
		storyNames,
		hasGetMeta,
		baseDirectory: entry.directory,
		titlePrefix: entry.titlePrefix,
	};
};

const scanStoryEntry = async (
	cwd: string,
	entry: StoryDirectoryConfig,
): Promise<ScannedStoryFile[]> => {
	const searchDir = path.resolve(cwd, entry.directory);
	if (!fs.existsSync(searchDir)) return [];

	const matched = await glob(entry.files ?? "**/*.stories.mc", {
		cwd: searchDir,
		absolute: true,
		onlyFiles: true,
	});

	return [...matched]
		.sort()
		.map((filePath) => readStoryFile(cwd, entry, filePath));
};

export const scanStoryFiles = async (
	config: ResolvedConfig,
): Promise<ScannedStoryFile[]> => {
	const nested = await Promise.all(
		config.stories.map((entry) => scanStoryEntry(config.cwd, entry)),
	);
	return dedupeByFilePath(nested.flat());
};
