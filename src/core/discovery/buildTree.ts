import type { AutoTitleConfig } from "../../config";
import { cleanPathSegments, resolveStoryTitle } from "./resolveTitle";
import type { ScannedStoryFile, StoryModuleRef, StoryTreeNode } from "./types";

const validateUniqueModules = (files: readonly ScannedStoryFile[]): void => {
	const seen = new Map<string, string>();
	for (const file of files) {
		const prev = seen.get(file.moduleName);
		if (prev) {
			throw new Error(
				`[monkey-story] Duplicate story module name "${file.moduleName}" found in "${prev}" and "${file.relativePath}".`,
			);
		}
		seen.set(file.moduleName, file.relativePath);
	}
};

const insertIntoTree = (
	node: StoryTreeNode,
	segments: readonly string[],
	mod: StoryModuleRef,
): StoryTreeNode => {
	const [head, ...rest] = segments;
	if (head === undefined) {
		return {
			...node,
			modules: [...node.modules, mod],
		};
	}

	const nextPath = node.path ? `${node.path}/${head}` : head;
	const existing = node.children.find((child) => child.label === head);

	const updatedChild = insertIntoTree(
		existing ?? { label: head, path: nextPath, children: [], modules: [] },
		rest,
		mod,
	);

	const children = existing
		? node.children.map((child) =>
				child.label === head ? updatedChild : child,
			)
		: [...node.children, updatedChild];

	return { ...node, children };
};

const compareNodes = (a: StoryTreeNode, b: StoryTreeNode): number => {
	const aIsFolder = a.children.length > 0 && a.modules.length === 0 ? 0 : 1;
	const bIsFolder = b.children.length > 0 && b.modules.length === 0 ? 0 : 1;
	return aIsFolder !== bIsFolder
		? aIsFolder - bIsFolder
		: a.label.localeCompare(b.label, "en");
};

const sortTree = (node: StoryTreeNode): StoryTreeNode => ({
	...node,
	children: node.children.map(sortTree).sort(compareNodes),
});

const collapseTree = (node: StoryTreeNode): StoryTreeNode => {
	const collapsedChildren = node.children.map(collapseTree);
	const onlyChild = collapsedChildren[0];

	if (
		node.path !== "" &&
		node.modules.length === 0 &&
		collapsedChildren.length === 1 &&
		onlyChild
	) {
		return {
			label: `${node.label}/${onlyChild.label}`,
			path: onlyChild.path,
			children: onlyChild.children,
			modules: onlyChild.modules,
		};
	}

	return { ...node, children: collapsedChildren };
};

export const buildStoryTree = (
	files: readonly ScannedStoryFile[],
	options: {
		readonly autoTitle: Required<AutoTitleConfig>;
		readonly collapseSingleChildFolders: boolean;
	},
): StoryTreeNode => {
	validateUniqueModules(files);

	const initialRoot: StoryTreeNode = {
		label: "Stories",
		path: "",
		children: [],
		modules: [],
	};

	const populated = files.reduce(
		(tree, file) =>
			insertIntoTree(
				tree,
				cleanPathSegments(resolveStoryTitle(file, options.autoTitle)),
				{
					moduleName: file.moduleName,
					relativePath: file.relativePath,
					hasGetMeta: file.hasGetMeta,
				},
			),
		initialRoot,
	);

	const sorted = sortTree(populated);
	return options.collapseSingleChildFolders ? collapseTree(sorted) : sorted;
};
