import {
	type ChildProcess,
	execFile,
	type SpawnOptions,
	spawn,
} from "node:child_process";
import { promisify } from "node:util";
import { getSdkExecutable, isWindows } from "./paths";
import type { SdkExecutableName } from "./types";

const execFileAsync = promisify(execFile);

const quoteCmdArg = (arg: string): string =>
	/[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '""')}"` : arg;

const buildWindowsCmdArgs = (
	command: string,
	args: readonly string[],
): readonly string[] => {
	const line = [quoteCmdArg(command), ...args.map(quoteCmdArg)].join(" ");
	return ["/d", "/s", "/c", `"${line}"`];
};

export const spawnSdkTool = (
	sdkBin: string | undefined,
	name: SdkExecutableName,
	args: readonly string[],
	options: SpawnOptions = {},
): ChildProcess => {
	const cmd = getSdkExecutable(sdkBin, name);

	if (isWindows()) {
		return spawn(
			process.env.ComSpec ?? "cmd.exe",
			[...buildWindowsCmdArgs(cmd, args)],
			{
				...options,
				windowsHide: options.windowsHide ?? true,
				windowsVerbatimArguments: true,
			},
		);
	}

	return spawn(cmd, [...args], options);
};

export const runSdkProcess = (
	sdkBin: string | undefined,
	name: SdkExecutableName,
	args: readonly string[],
): Promise<{ readonly code: number | null; readonly output: string }> =>
	new Promise((resolve, reject) => {
		const cmd = getSdkExecutable(sdkBin, name);
		const child = spawnSdkTool(sdkBin, name, args, {
			stdio: ["ignore", "pipe", "pipe"],
		});

		const chunks: Buffer[] = [];
		const collect = (chunk: Buffer): void => {
			chunks.push(chunk);
		};

		child.stdout?.on("data", collect);
		child.stderr?.on("data", collect);

		child.on("error", (err) => {
			reject(
				new Error(
					`[monkey-story] Failed to execute "${cmd}": ${err.message}\n` +
						`Ensure Connect IQ SDK is installed and GARMIN_SDK_BIN is configured.`,
				),
			);
		});

		child.on("close", (code) => {
			resolve({
				code,
				output: Buffer.concat(chunks).toString("utf-8").trim(),
			});
		});
	});

export const terminateProcessTree = async (
	child: ChildProcess,
): Promise<void> => {
	child.stdout?.destroy();
	child.stderr?.destroy();

	if (child.exitCode !== null || child.signalCode !== null) {
		return;
	}

	if (isWindows() && child.pid !== undefined) {
		try {
			await execFileAsync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
				windowsHide: true,
			});
			return;
		} catch {
			// Fallback if already finished
		}
	}

	if (!isWindows() && child.pid !== undefined) {
		try {
			process.kill(-child.pid, "SIGTERM");
			child.unref();
			return;
		} catch {
			// If not detached, fall back to a standalone kill operation.
		}
	}

	try {
		child.kill("SIGTERM");
	} catch {
		// ignore
	}
	child.unref();
};
