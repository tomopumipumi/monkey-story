import type { ChildProcess } from "node:child_process";
import { spawnSdkTool } from "./process";
import type { LaunchOptions } from "./types";

const attachLineLogger = (
	stream: NodeJS.ReadableStream | null,
	onLog?: (line: string) => void,
): void => {
	if (!stream) return;
	let buffer = "";
	stream.setEncoding("utf8");
	stream.on("data", (chunk: string) => {
		buffer += chunk;
		const lines = buffer.split(/\r?\n/);
		buffer = lines.pop() ?? "";
		for (const line of lines) {
			if (line.trim().length > 0) {
				onLog?.(line);
			}
		}
	});
	stream.on("end", () => {
		if (buffer.trim().length > 0) {
			onLog?.(buffer);
		}
	});
};

export const launchInSimulator = (options: LaunchOptions): ChildProcess => {
	const child = spawnSdkTool(
		options.sdkBin,
		"monkeydo",
		[options.prgPath, options.device],
		{
			detached: process.platform !== "win32",
			stdio: ["ignore", "pipe", "pipe"],
		},
	);

	attachLineLogger(child.stdout, options.onLog);
	attachLineLogger(child.stderr, options.onLog);

	return child;
};
