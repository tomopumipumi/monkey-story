import {
	type DictionaryLiteralSummary,
	extractDictionariesFromArray,
	findReturnBlock,
	type ModuleNode,
	parseDictionaryStrings,
	parseMonkeyC,
	type TokenStream,
} from "../../parser";
import type { ParsedStoryFile } from "./types";

const STORY_ENTRY_KEYS = ["view", "render", "drawable"] as const;

const findFunction = (mod: ModuleNode, name: string) =>
	mod.functions.find((fn) => fn.name === name);

const extractExplicitTitle = (
	stream: TokenStream,
	mod: ModuleNode,
): string | undefined => {
	const metaFn = findFunction(mod, "getMeta");
	if (!metaFn) return undefined;
	const dictOpen = findReturnBlock(stream, metaFn.body, "{");
	return dictOpen !== undefined
		? parseDictionaryStrings(stream, dictOpen).get("title")
		: undefined;
};

const validateStoryDict = (
	dict: DictionaryLiteralSummary,
	index: number,
	filePath: string,
): string | undefined => {
	const explicitName = dict.stringFields.get("name");
	const label = explicitName ?? `#${index}`;
	const foundEntries = STORY_ENTRY_KEYS.filter((k) => dict.keys.includes(k));

	if (foundEntries.length > 1) {
		const list = foundEntries.map((k) => `:${k}`).join(", ");
		throw new Error(
			`[monkey-story] Story "${label}" in "${filePath}" specifies multiple entry keys (${list}). ` +
				`Use only one of :view, :render, or :drawable.`,
		);
	}

	if (foundEntries.length === 0) {
		throw new Error(
			`[monkey-story] Story "${label}" in "${filePath}" must specify one of :view, :render, or :drawable.`,
		);
	}

	return explicitName;
};

const extractAndValidateStoryNames = (
	stream: TokenStream,
	mod: ModuleNode,
	filePath: string,
): readonly string[] => {
	const storiesFn = findFunction(mod, "getStories");
	if (!storiesFn) return [];
	const arrayOpen = findReturnBlock(stream, storiesFn.body, "[");
	if (arrayOpen === undefined) return [];

	return extractDictionariesFromArray(stream, arrayOpen).flatMap(
		(dict, index) => {
			const name = validateStoryDict(dict, index, filePath);
			return name !== undefined ? [name] : [];
		},
	);
};

export const parseStoryFileContent = (
	code: string,
	filePath: string,
): ParsedStoryFile => {
	const { stream, modules } = parseMonkeyC(code);
	if (modules.length === 0) {
		throw new Error(
			`[monkey-story] No module declaration found in "${filePath}". ` +
				`Define "(:story) module <Name>Stories { ... }".`,
		);
	}

	const withStories = modules.filter(
		(m) => findFunction(m, "getStories") !== undefined,
	);
	const annotated = withStories.filter((m) => m.annotations.includes("story"));

	if (annotated.length > 1) {
		const names = annotated.map((m) => m.moduleName).join(", ");
		throw new Error(
			`[monkey-story] Multiple (:story) modules with "getStories()" found in "${filePath}": ${names}.`,
		);
	}

	const selected = annotated[0] ?? withStories[0];
	if (!selected) {
		const fallback =
			modules.find((m) => m.annotations.includes("story")) ?? modules[0];
		throw new Error(
			`[monkey-story] Module "${fallback?.moduleName ?? "unknown"}" in "${filePath}" is missing "function getStories()".`,
		);
	}

	return {
		moduleName: selected.moduleName,
		explicitTitle: extractExplicitTitle(stream, selected),
		storyNames: extractAndValidateStoryNames(stream, selected, filePath),
		hasStoryAnnotation: selected.annotations.includes("story"),
		hasGetMeta: findFunction(selected, "getMeta") !== undefined,
	};
};
