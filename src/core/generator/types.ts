export interface GenerateResult {
	readonly generatedDir: string;
	readonly registryPath: string;
	readonly junglePath: string;
	readonly manifestPath: string;
}

export interface CaptureBuildOptions {
	readonly enabled?: boolean;
	readonly settleMs?: number;
	readonly captureDelayMs?: number;
}

export interface OriginalJungleFile {
	readonly filePath: string;
	readonly content: string;
}
