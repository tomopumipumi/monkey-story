import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { SdkExecutableName } from "./types";

export const isWindows = (
	platform: NodeJS.Platform = process.platform,
): boolean => platform === "win32";

export const getCurrentSdkConfigPath = (
	platform: NodeJS.Platform = process.platform,
	homedir: string = os.homedir(),
	appData: string | undefined = process.env.APPDATA,
): string => {
	if (platform === "win32") {
		const base = appData ?? path.join(homedir, "AppData", "Roaming");
		return path.join(base, "Garmin", "ConnectIQ", "current-sdk.cfg");
	}
	if (platform === "darwin") {
		return path.join(
			homedir,
			"Library",
			"Application Support",
			"Garmin",
			"ConnectIQ",
			"current-sdk.cfg",
		);
	}
	return path.join(homedir, ".Garmin", "ConnectIQ", "current-sdk.cfg");
};

export const getSdkExecutable = (
	sdkBin: string | undefined,
	name: SdkExecutableName,
	platform: NodeJS.Platform = process.platform,
): string => {
	const filename = isWindows(platform) ? `${name}.bat` : name;
	return sdkBin ? path.join(sdkBin, filename) : filename;
};

const resolveSdkDir = (rawDir: string | undefined): string | undefined => {
	if (!rawDir) return undefined;
	const trimmed = rawDir.trim().replace(/^["']|["']$/g, "");
	if (!trimmed) return undefined;

	const expanded = trimmed.startsWith("~/")
		? path.join(os.homedir(), trimmed.slice(2))
		: trimmed;

	const binSubdir = path.join(expanded, "bin");
	if (fs.existsSync(binSubdir) && fs.statSync(binSubdir).isDirectory()) {
		return binSubdir;
	}
	if (fs.existsSync(expanded) && fs.statSync(expanded).isDirectory()) {
		return expanded;
	}
	return undefined;
};

const resolveSdkBinFromConfig = (cfgPath: string): string | undefined => {
	if (!fs.existsSync(cfgPath)) return undefined;
	return resolveSdkDir(fs.readFileSync(cfgPath, "utf-8"));
};

export const resolveSdkBin = (explicitSdk?: string): string | undefined =>
	resolveSdkDir(explicitSdk) ??
	resolveSdkDir(process.env.GARMIN_SDK_BIN) ??
	resolveSdkDir(process.env.CONNECTIQ_SDK_BIN) ??
	resolveSdkDir(process.env.CIQ_SDK_BIN) ??
	resolveSdkBinFromConfig(getCurrentSdkConfigPath());
