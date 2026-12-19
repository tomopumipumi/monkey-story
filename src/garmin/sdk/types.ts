import type { TypecheckLevel } from "../../config";

export type SdkExecutableName = "monkeyc" | "monkeydo" | "connectiq";

export interface CompileOptions {
	readonly sdkBin?: string;
	readonly device: string;
	readonly developerKey: string;
	readonly junglePath: string;
	readonly outputPath: string;
	readonly typecheckLevel: TypecheckLevel;
	readonly warnings?: boolean;
	readonly retryOnUnsupportedPermissions?: boolean;
	readonly onLog?: (message: string) => void;
}

export interface LaunchOptions {
	readonly sdkBin?: string;
	readonly prgPath: string;
	readonly device: string;
	readonly onLog?: (line: string) => void;
}
