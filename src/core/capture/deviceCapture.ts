import path from "node:path";
import {
	type CaptureWindowFn,
	spawnSdkTool,
	terminateProcessTree,
} from "../../garmin";
import type { CapturedStoryItem, RunAllDeviceCapturesOptions } from "./types";

const START_RE = /^\[monkey-story:start\]\s+(\d+)\|([^|]*)\|(.*)$/;
const SKIP_RE = /^\[monkey-story:skip\]\s+(\d+)\|([^|]*)\|([^|]*)\|(.*)$/;
const READY_RE = /^\[monkey-story:ready\]\s+(\d+)\|([^|]*)\|(.*)$/;
const ERROR_RE = /^\[monkey-story:error\]\s+(\d+)\|([^|]*)\|([^|]*)\|(.*)$/;
const DONE_RE = /^\[monkey-story:done\]$/;
const PERCENT_SEQ_RE = /(?:%[0-9A-Fa-f]{2})+/g;

const INITIAL_STALL_TIMEOUT_MS = 45_000;
const DEFAULT_STEP_STALL_TIMEOUT_MS = 30_000;
const MAX_RECENT_LOGS = 20;

export interface SingleDeviceCaptureResult {
	readonly images: Readonly<Record<string, string>>;
	readonly skipped: Readonly<Record<string, string>>;
	readonly errors: Readonly<Record<string, string>>;
}

const toSafeFileName = (
	index: number,
	folderPath: string,
	label: string,
): string => {
	const slug = `${folderPath}__${label}`
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 80);
	const prefix = String(index).padStart(3, "0");
	return `${prefix}-${slug || "story"}.png`;
};

const registerStory = (
	storyMap: Map<string, CapturedStoryItem>,
	index: number,
	folderPath: string,
	label: string,
): string => {
	const storyId = folderPath ? `${folderPath}::${label}` : label;
	if (!storyMap.has(storyId)) {
		storyMap.set(storyId, {
			id: storyId,
			folderPath,
			label,
			order: index,
		});
	}
	return storyId;
};

export const decodeLogField = (raw: string): string =>
	raw.replace(PERCENT_SEQ_RE, (seq) => {
		try {
			return decodeURIComponent(seq);
		} catch {
			return seq;
		}
	});

export const captureSingleDevice = (
	sdkBin: string | undefined,
	deviceId: string,
	prgPath: string,
	captureFn: CaptureWindowFn,
	options: RunAllDeviceCapturesOptions,
	storyMap: Map<string, CapturedStoryItem>,
): Promise<SingleDeviceCaptureResult> =>
	new Promise((resolve, reject) => {
		const images: Record<string, string> = {};
		const skipped: Record<string, string> = {};
		const errors: Record<string, string> = {};

		const explicitTotalTimeoutMs = options.deviceTimeoutMs;
		const stepStallTimeoutMs =
			options.stepStallTimeoutMs ?? DEFAULT_STEP_STALL_TIMEOUT_MS;
		const initialStallTimeoutMs = Math.max(
			INITIAL_STALL_TIMEOUT_MS,
			stepStallTimeoutMs,
		);

		const child = spawnSdkTool(sdkBin, "monkeydo", [prgPath, deviceId], {
			detached: process.platform !== "win32",
			stdio: ["ignore", "pipe", "pipe"],
		});

		let settled = false;
		let buffer = "";
		let stderrLog = "";
		const recentLogs: string[] = [];
		let captureQueue = Promise.resolve();
		let inFlightCaptures = 0;
		let readyCount = 0;
		let capturedCount = 0;
		let skippedCount = 0;
		let errorCount = 0;
		let lastStartedLabel: string | undefined;
		let lastReadyLabel: string | undefined;
		let stallTimer: NodeJS.Timeout | undefined;
		let totalTimer: NodeJS.Timeout | undefined;

		const pushLog = (line: string): void => {
			recentLogs.push(line);
			if (recentLogs.length > MAX_RECENT_LOGS) {
				recentLogs.shift();
			}
		};

		const formatProgress = (): string => {
			const parts = [
				`captured=${capturedCount}/${readyCount}`,
				...(skippedCount > 0 ? [`skipped=${skippedCount}`] : []),
				...(errorCount > 0 ? [`errors=${errorCount}`] : []),
				`lastReady=${lastReadyLabel ?? "none"}`,
			];
			if (lastStartedLabel && lastStartedLabel !== lastReadyLabel) {
				parts.push(`current=${lastStartedLabel}`);
			}
			return parts.join(", ");
		};

		const formatDiagnostics = (): string => {
			const chunks: string[] = [];
			if (recentLogs.length > 0) {
				chunks.push(`Simulator output:\n${recentLogs.join("\n")}`);
			}
			const stderrTrimmed = stderrLog.trim();
			if (stderrTrimmed) {
				chunks.push(`stderr:\n${stderrTrimmed}`);
			}
			return chunks.length > 0 ? `\n${chunks.join("\n")}` : "";
		};

		const finish = (err?: Error): void => {
			if (settled) return;
			settled = true;
			if (stallTimer) clearTimeout(stallTimer);
			if (totalTimer) clearTimeout(totalTimer);

			void terminateProcessTree(child).finally(() => {
				if (err) {
					reject(err);
				} else {
					resolve({ images, skipped, errors });
				}
			});
		};

		const resetStallTimer = (ms: number): void => {
			if (stallTimer) clearTimeout(stallTimer);
			stallTimer = setTimeout(() => {
				finish(
					new Error(
						`Capture stalled on "${deviceId}" (no progress for ${ms}ms; ${formatProgress()}).${formatDiagnostics()}`,
					),
				);
			}, ms);
		};

		resetStallTimer(initialStallTimeoutMs);

		if (explicitTotalTimeoutMs !== undefined) {
			totalTimer = setTimeout(() => {
				finish(
					new Error(
						`Timed out waiting for capture completion on "${deviceId}" (${explicitTotalTimeoutMs}ms; ${formatProgress()}).${formatDiagnostics()}`,
					),
				);
			}, explicitTotalTimeoutMs);
		}

		const handleLine = (rawLine: string): void => {
			if (settled) return;
			const line = rawLine.trim();
			if (!line) return;

			const startMatch = START_RE.exec(line);
			if (startMatch) {
				const index = Number(startMatch[1]);
				const folderPath = decodeLogField(startMatch[2] ?? "");
				const label = decodeLogField(startMatch[3] ?? `Story ${index}`);
				const displayPath = folderPath ? `${folderPath}/${label}` : label;
				registerStory(storyMap, index, folderPath, label);
				lastStartedLabel = `#${index} ${displayPath}`;
				return;
			}

			const skipMatch = SKIP_RE.exec(line);
			if (skipMatch) {
				const index = Number(skipMatch[1]);
				const folderPath = decodeLogField(skipMatch[2] ?? "");
				const label = decodeLogField(skipMatch[3] ?? `Story ${index}`);
				const reason = decodeLogField(skipMatch[4] ?? "") || "skipped";
				const displayPath = folderPath ? `${folderPath}/${label}` : label;
				const storyId = registerStory(storyMap, index, folderPath, label);

				skipped[storyId] = reason;
				skippedCount += 1;
				options.onProgress?.(
					`  [${deviceId}] skipped: ${displayPath} (${reason})`,
				);
				if (inFlightCaptures === 0) {
					resetStallTimer(stepStallTimeoutMs);
				}
				return;
			}

			const errorMatch = ERROR_RE.exec(line);
			if (errorMatch) {
				const index = Number(errorMatch[1]);
				const folderPath = decodeLogField(errorMatch[2] ?? "");
				const label = decodeLogField(errorMatch[3] ?? `Story ${index}`);
				const msg = decodeLogField(errorMatch[4] ?? "") || "Unknown error";
				const displayPath = folderPath ? `${folderPath}/${label}` : label;
				const storyId = registerStory(storyMap, index, folderPath, label);

				errors[storyId] = msg;
				errorCount += 1;
				options.onProgress?.(
					`  [${deviceId}] story error (#${index} ${displayPath}): ${msg}`,
				);
				pushLog(line);
				if (inFlightCaptures === 0) {
					resetStallTimer(stepStallTimeoutMs);
				}
				return;
			}

			const readyMatch = READY_RE.exec(line);
			if (readyMatch) {
				const index = Number(readyMatch[1]);
				const folderPath = decodeLogField(readyMatch[2] ?? "");
				const label = decodeLogField(readyMatch[3] ?? `Story ${index}`);
				const displayPath = folderPath ? `${folderPath}/${label}` : label;
				const storyId = registerStory(storyMap, index, folderPath, label);

				readyCount += 1;
				lastReadyLabel = `#${index} ${displayPath}`;

				const fileName = toSafeFileName(index, folderPath, label);
				const relPosix = `images/${deviceId}/${fileName}`;
				const absPath = path.join(options.reportDir, relPosix);

				const wasIdle = inFlightCaptures === 0;
				inFlightCaptures += 1;
				if (wasIdle) {
					resetStallTimer(stepStallTimeoutMs);
				}

				captureQueue = captureQueue
					.then(async () => {
						if (settled) return;
						await captureFn(absPath);
						images[storyId] = relPosix;
						capturedCount += 1;
						inFlightCaptures -= 1;
						resetStallTimer(stepStallTimeoutMs);
						options.onProgress?.(`  [${deviceId}] captured: ${displayPath}`);
					})
					.catch((err: unknown) => {
						finish(err instanceof Error ? err : new Error(String(err)));
					});
				return;
			}

			if (DONE_RE.test(line)) {
				captureQueue
					.then(() => finish())
					.catch((err: unknown) =>
						finish(err instanceof Error ? err : new Error(String(err))),
					);
				return;
			}

			pushLog(line);
		};

		child.stdout?.setEncoding("utf8");
		child.stdout?.on("data", (chunk: string) => {
			buffer += chunk;
			const lines = buffer.split(/\r?\n/);
			buffer = lines.pop() ?? "";
			for (const line of lines) {
				handleLine(line);
			}
		});

		child.stderr?.setEncoding("utf8");
		child.stderr?.on("data", (chunk: string) => {
			stderrLog += chunk;
		});

		child.on("error", (err) => finish(err));
		child.on("close", (code) => {
			if (buffer.trim()) handleLine(buffer);
			if (!settled) {
				captureQueue
					.then(() => {
						const hasAnyOutcome =
							Object.keys(images).length > 0 ||
							Object.keys(skipped).length > 0 ||
							Object.keys(errors).length > 0;
						if (hasAnyOutcome && code === 0) {
							finish();
						} else {
							finish(
								new Error(
									`monkeydo exited prematurely (code=${code}) for "${deviceId}" (${formatProgress()}).${formatDiagnostics()}`,
								),
							);
						}
					})
					.catch((err: unknown) =>
						finish(err instanceof Error ? err : new Error(String(err))),
					);
			}
		});
	});
