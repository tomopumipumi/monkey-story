export interface StoryDirectoryConfig {
	readonly directory: string;
	readonly files?: string;
	readonly titlePrefix?: string;
}

export interface AutoTitleConfig {
	readonly dedupeDirectoryName?: boolean;
	readonly segmentFormat?: "as-is" | "capitalize";
}

export type CaptureDisplayMode = "auto" | "gui" | "xvfb";

export interface CaptureConfig {
	readonly devices?: readonly string[];
	readonly display?: CaptureDisplayMode;
	readonly delayMs?: number;
	readonly settleMs?: number;
	readonly timeoutMs?: number;
	readonly reportDir?: string;
	readonly includeSource?: boolean;
	readonly keepAnnotations?: boolean;
}

export interface ResolvedCaptureConfig {
	readonly devices?: readonly string[];
	readonly display: CaptureDisplayMode;
	readonly delayMs: number;
	readonly settleMs: number;
	readonly timeoutMs?: number;
	readonly reportDir?: string;
	readonly includeSource: boolean;
	readonly keepAnnotations: boolean;
}

export type TypecheckLevel = 0 | 1 | 2 | 3;

export interface MonkeyStoryConfig {
	readonly $schema?: string;
	readonly stories?: Array<string | StoryDirectoryConfig>;
	readonly device?: string;
	readonly developerKey?: string;
	readonly manifestPath?: string;
	readonly junglePaths?: readonly string[];
	readonly sourcePaths?: string[];
	readonly resourcePaths?: string[];
	readonly outDir?: string;
	readonly collapseSingleChildFolders?: boolean;
	readonly autoTitle?: AutoTitleConfig;
	readonly capture?: CaptureConfig;
	readonly typecheckLevel?: TypecheckLevel;
	readonly excludeAnnotations?: readonly string[];
}

export interface ResolvedConfig {
	readonly cwd: string;
	readonly stories: StoryDirectoryConfig[];
	readonly device: string;
	readonly developerKey?: string;
	readonly manifestPath: string;
	readonly junglePaths: readonly string[];
	readonly sourcePaths: string[];
	readonly resourcePaths: string[];
	readonly outDir: string;
	readonly collapseSingleChildFolders: boolean;
	readonly autoTitle: Required<AutoTitleConfig>;
	readonly capture: ResolvedCaptureConfig;
	readonly typecheckLevel: TypecheckLevel;
	readonly excludeAnnotations: readonly string[];
}
