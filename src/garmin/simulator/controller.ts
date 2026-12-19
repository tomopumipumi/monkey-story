import type { ChildProcess } from "node:child_process";
import { spawnSdkTool, terminateProcessTree } from "../sdk";
import { isSimulatorRunning } from "./portProbe";

const DEFAULT_POLL_INTERVAL_MS = 300;
const DEFAULT_STARTUP_TIMEOUT_MS = 15000;
const GUI_READY_GRACE_MS = 500;

export interface SimulatorController {
	readonly ensureRunning: (
		sdkBin?: string,
		timeoutMs?: number,
		envOverride?: NodeJS.ProcessEnv,
	) => Promise<boolean>;
	readonly stopIfSpawned: () => Promise<void>;
}

const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));

const buildSimulatorEnv = (
	baseEnv: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv => {
	if (process.platform !== "linux") {
		return baseEnv;
	}
	const env: NodeJS.ProcessEnv = {
		...baseEnv,
		GDK_BACKEND: "x11",
	};
	delete env.WAYLAND_DISPLAY;
	return env;
};

const pollUntil = async (
	predicate: () => Promise<boolean>,
	deadline: number,
	intervalMs: number = DEFAULT_POLL_INTERVAL_MS,
): Promise<boolean> => {
	if (await predicate()) return true;
	if (Date.now() >= deadline) return false;
	await sleep(intervalMs);
	return pollUntil(predicate, deadline, intervalMs);
};

export const createSimulatorController = (): SimulatorController => {
	const state: { process: ChildProcess | null } = { process: null };

	const stopIfSpawned = async (): Promise<void> => {
		const proc = state.process;
		if (!proc) return;
		console.log("[monkey-story] Stopping simulator...");
		state.process = null;
		await terminateProcessTree(proc);
	};

	const ensureRunning = async (
		sdkBin?: string,
		timeoutMs: number = DEFAULT_STARTUP_TIMEOUT_MS,
		envOverride?: NodeJS.ProcessEnv,
	): Promise<boolean> => {
		if (await isSimulatorRunning()) {
			return false;
		}

		console.log("[monkey-story] Starting Connect IQ simulator...");

		const child = spawnSdkTool(sdkBin, "connectiq", [], {
			detached: process.platform !== "win32",
			stdio: "ignore",
			windowsHide: false,
			env: buildSimulatorEnv(envOverride),
		});

		state.process = child;
		child.once("exit", () => {
			if (state.process === child) {
				state.process = null;
			}
		});

		const ready = await pollUntil(isSimulatorRunning, Date.now() + timeoutMs);
		if (!ready) {
			await stopIfSpawned();
			throw new Error(
				`[monkey-story] Timed out waiting for Connect IQ simulator (${timeoutMs}ms). ` +
					`Check DISPLAY/WSLg/Xvfb settings or launch connectiq manually.`,
			);
		}

		await sleep(GUI_READY_GRACE_MS);
		return true;
	};

	return { ensureRunning, stopIfSpawned };
};
