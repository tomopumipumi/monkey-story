import type { CaptureDisplayMode, TypecheckLevel } from "../../config";
import type { CaptureWindowFn } from "../../garmin";

export interface StorySourceLocation {
	readonly filePath: string;
	/** 1-based inclusive */
	readonly startLine?: number;
	/** 1-based inclusive */
	readonly endLine?: number;
}

export interface CapturedStoryItem {
	readonly id: string;
	readonly folderPath: string;
	readonly label: string;
	readonly order: number;
	readonly source?: StorySourceLocation;
}

export interface FolderSourceEntry {
	readonly folderPath: string;
	readonly filePath: string;
}

export interface StorySourceIndex {
	readonly sources: Readonly<Record<string, string>>;
	readonly filesByFolder: Readonly<Record<string, readonly string[]>>;
}

export interface CaptureReportData {
	readonly generatedAt: string;
	readonly projectName: string;
	readonly devices: readonly CaptureDeviceResult[];
	readonly stories: readonly CapturedStoryItem[];
	readonly sources?: Readonly<Record<string, string>>;
}

export interface CaptureDeviceResult {
	readonly deviceId: string;
	readonly status: "ok" | "build_failed" | "runtime_failed";
	readonly error?: string;
	readonly images: Readonly<Record<string, string>>;
}

export interface CaptureReportData {
	readonly generatedAt: string;
	readonly projectName: string;
	readonly devices: readonly CaptureDeviceResult[];
	readonly stories: readonly CapturedStoryItem[];
}

export interface RunAllDeviceCapturesOptions {
	readonly devices: readonly string[];
	readonly junglePath: string;
	readonly developerKeyPath: string;
	readonly outDir: string;
	readonly reportDir: string;
	readonly projectName: string;
	readonly sdkBinDir?: string;
	readonly typecheckLevel?: TypecheckLevel;
	readonly autoStartSimulator?: boolean;
	readonly keepAwake?: boolean;
	readonly deviceTimeoutMs?: number;
	readonly stepStallTimeoutMs?: number;
	readonly betweenDevicesDelayMs?: number;
	readonly captureCommand?: string;
	readonly captureWindow?: CaptureWindowFn;
	readonly displayMode?: CaptureDisplayMode;
	readonly storySources?: StorySourceIndex;
	readonly onProgress?: (message: string) => void;
}
