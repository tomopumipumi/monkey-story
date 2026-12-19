export interface ParsedStoryFile {
	readonly moduleName: string;
	readonly explicitTitle?: string;
	readonly storyNames: readonly string[];
	readonly hasStoryAnnotation: boolean;
	readonly hasGetMeta?: boolean;
}

export interface ScannedStoryFile {
	readonly filePath: string;
	readonly relativePath: string;
	readonly moduleName: string;
	readonly explicitTitle?: string;
	readonly storyNames?: readonly string[];
	readonly hasGetMeta?: boolean;
	readonly baseDirectory: string;
	readonly titlePrefix?: string;
}

export interface StoryModuleRef {
	readonly moduleName: string;
	readonly relativePath: string;
	readonly hasGetMeta?: boolean;
}

export interface StoryTreeNode {
	label: string;
	path: string;
	children: StoryTreeNode[];
	modules: StoryModuleRef[];
}
