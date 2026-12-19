import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { terminateProcessTree } from "../../sdk";
import { assertPngCreated } from "../common";
import type { CaptureSession, CaptureWindowFn } from "../types";
import winCaptureScript from "./winCapture.ps1";

interface PendingResponse {
	readonly resolve: (line: string) => void;
	readonly reject: (err: Error) => void;
}

export const createWindowsCaptureSession = (): CaptureSession => {
	let child: ChildProcess | null = null;
	let readyPromise: Promise<void> | null = null;
	let pending: PendingResponse | null = null;
	let stdoutBuffer = "";
	let stderrLog = "";

	const failPending = (err: Error): void => {
		const current = pending;
		pending = null;
		current?.reject(err);
	};

	const waitNextLine = (timeoutMs: number): Promise<string> =>
		new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				if (pending) {
					pending = null;
					reject(
						new Error(
							`[monkey-story] Windows screenshot helper timed out (${timeoutMs}ms).`,
						),
					);
				}
			}, timeoutMs);

			pending = {
				resolve: (line) => {
					clearTimeout(timer);
					resolve(line);
				},
				reject: (err) => {
					clearTimeout(timer);
					reject(err);
				},
			};
		});

	const ensureStarted = (): Promise<void> => {
		if (readyPromise) return readyPromise;

		const encoded = Buffer.from(winCaptureScript, "utf16le").toString("base64");
		const proc = spawn(
			"powershell.exe",
			["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
			{
				stdio: ["pipe", "pipe", "pipe"],
				windowsHide: true,
			},
		);
		child = proc;
		stdoutBuffer = "";
		stderrLog = "";

		proc.stdout?.setEncoding("utf8");
		proc.stdout?.on("data", (chunk: string) => {
			stdoutBuffer += chunk;
			const lines = stdoutBuffer.split(/\r?\n/);
			stdoutBuffer = lines.pop() ?? "";
			for (const raw of lines) {
				const line = raw.trim();
				if (!line) continue;
				const current = pending;
				pending = null;
				current?.resolve(line);
			}
		});

		proc.stderr?.setEncoding("utf8");
		proc.stderr?.on("data", (chunk: string) => {
			stderrLog += chunk;
		});

		proc.on("error", (err) => {
			child = null;
			readyPromise = null;
			failPending(err);
		});

		proc.on("close", (code) => {
			child = null;
			readyPromise = null;
			const detail = stderrLog.trim();
			failPending(
				new Error(
					`[monkey-story] Windows screenshot helper exited unexpectedly (code=${code})${detail ? `: ${detail}` : ""}`,
				),
			);
		});

		readyPromise = waitNextLine(15_000).then((line) => {
			if (line !== "READY") {
				throw new Error(
					`[monkey-story] Unexpected handshake from Windows screenshot helper: "${line}"`,
				);
			}
		});

		return readyPromise;
	};

	const capture: CaptureWindowFn = async (destPngPath: string) => {
		fs.mkdirSync(path.dirname(destPngPath), { recursive: true });
		await ensureStarted();

		if (!child?.stdin?.writable) {
			throw new Error(
				`[monkey-story] Windows screenshot helper stdin is not writable.`,
			);
		}

		const responsePromise = waitNextLine(10_000);
		const encodedPath = Buffer.from(destPngPath, "utf-8").toString("base64");
		child.stdin.write(`${encodedPath}\n`);

		const line = await responsePromise;
		if (line.startsWith("ERR:")) {
			throw new Error(`[monkey-story] ${line.slice(4)}`);
		}
		if (line !== "OK") {
			throw new Error(
				`[monkey-story] Unexpected response from Windows screenshot helper: "${line}"`,
			);
		}

		assertPngCreated(
			destPngPath,
			"Check that the simulator window is not minimized.",
		);
	};

	const dispose = async (): Promise<void> => {
		const proc = child;
		child = null;
		readyPromise = null;
		if (!proc) return;

		try {
			if (proc.stdin?.writable) {
				proc.stdin.write("EXIT\n");
				proc.stdin.end();
			}
		} catch {
			// ignore
		}

		await new Promise<void>((resolve) => {
			if (proc.exitCode !== null || proc.signalCode !== null) {
				resolve();
				return;
			}
			const timer = setTimeout(() => {
				void terminateProcessTree(proc).finally(resolve);
			}, 1500);
			proc.once("close", () => {
				clearTimeout(timer);
				resolve();
			});
		});
	};

	return { capture, dispose };
};
