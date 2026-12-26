import { type ChildProcess, execFile } from "node:child_process";
import { promisify } from "node:util";
import { spawnSdkTool, terminateProcessTree } from "../sdk";
import {
	getOpenSimulatorPorts,
	hasSimulatorProcess,
	isSimulatorRunning,
	SIMULATOR_PORTS,
} from "./portProbe";

const execFileAsync = promisify(execFile);

const DEFAULT_POLL_INTERVAL_MS = 300;
const DEFAULT_STARTUP_TIMEOUT_MS = 15_000;
const DEFAULT_STOP_TIMEOUT_MS = 4_000;
const FORCE_STOP_TIMEOUT_MS = 2_000;
const GUI_READY_GRACE_MS = 500;
const POST_STOP_GRACE_MS = 300;

export interface SimulatorController {
	readonly ensureRunning: (
		sdkBin?: string,
		timeoutMs?: number,
		envOverride?: NodeJS.ProcessEnv,
	) => Promise<boolean>;
	readonly stop: (timeoutMs?: number) => Promise<boolean>;
	readonly stopIfSpawned: () => Promise<void>;
}

const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));

const tryExecFile = async (
	command: string,
	args: readonly string[],
): Promise<void> => {
	try {
		await execFileAsync(command, [...args], { windowsHide: true });
	} catch {
		// Ignore non-zero exit codes, such as those occurring when a process does not exist.
	}
};

const killSimulatorProcesses = async (force: boolean): Promise<void> => {
	if (process.platform === "win32") {
		await tryExecFile("taskkill", ["/IM", "simulator.exe", "/T", "/F"]);
		return;
	}
	await tryExecFile("pkill", [force ? "-KILL" : "-TERM", "-x", "simulator"]);
};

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
	const state: { process: ChildProcess | null; spawned: boolean } = {
		process: null,
		spawned: false,
	};

	const stop = async (
		timeoutMs: number = DEFAULT_STOP_TIMEOUT_MS,
	): Promise<boolean> => {
		const proc = state.process;
		state.process = null;
		state.spawned = false;

		if (proc) {
			await terminateProcessTree(proc);
		}

		if (!(await isSimulatorRunning())) {
			return true;
		}

		await killSimulatorProcesses(false);
		let closed = await pollUntil(
			async () => !(await isSimulatorRunning()),
			Date.now() + timeoutMs,
			200,
		);

		if (!closed && process.platform !== "win32") {
			await killSimulatorProcesses(true);
			closed = await pollUntil(
				async () => !(await isSimulatorRunning()),
				Date.now() + FORCE_STOP_TIMEOUT_MS,
				200,
			);
		}

		if (closed) {
			await sleep(POST_STOP_GRACE_MS);
		}
		return closed;
	};

	const stopIfSpawned = async (): Promise<void> => {
		if (!state.spawned && !state.process) return;
		console.log("[monkey-story] Stopping simulator...");
		await stop();
	};

	const ensureRunning = async (
		sdkBin?: string,
		timeoutMs: number = DEFAULT_STARTUP_TIMEOUT_MS,
		envOverride?: NodeJS.ProcessEnv,
	): Promise<boolean> => {
		if (await isSimulatorRunning()) {
			return false;
		}

		const primaryPort = SIMULATOR_PORTS[0];
		const occupiedPorts = new Set(await getOpenSimulatorPorts());
		console.log("[monkey-story] Starting Connect IQ simulator...");
		if (occupiedPorts.has(primaryPort)) {
			const hint =
				process.platform === "win32"
					? `Run: Get-NetTCPConnection -LocalPort ${primaryPort} -State Listen`
					: `Run: ss -tlnp | grep :${primaryPort}  (or lsof -i :${primaryPort})`;
			throw new Error(
				`[monkey-story] Port ${primaryPort} is already in use by another process. ` +
					`Connect IQ's monkeydo connects to port ${primaryPort} first and will hang or fail to load the app. ` +
					`Stop the conflicting process and try again. (${hint})`,
			);
		}

		const child = spawnSdkTool(sdkBin, "connectiq", [], {
			detached: process.platform !== "win32",
			stdio: "ignore",
			windowsHide: false,
			env: buildSimulatorEnv(envOverride),
		});

		state.process = child;
		state.spawned = true;
		child.once("exit", () => {
			if (state.process === child) {
				state.process = null;
			}
		});

		const isNewSimulatorReady = async (): Promise<boolean> => {
			if (!(await hasSimulatorProcess())) return false;
			const openPorts = await getOpenSimulatorPorts();
			return openPorts.some((port) => !occupiedPorts.has(port));
		};

		const ready = await pollUntil(isNewSimulatorReady, Date.now() + timeoutMs);
		if (!ready) {
			await stop();
			const portHint =
				occupiedPorts.size > 0
					? ` Port(s) ${[...occupiedPorts].join(", ")} were occupied by another process — closing conflicting apps may resolve this.`
					: "";
			throw new Error(
				`[monkey-story] Timed out waiting for Connect IQ simulator (${timeoutMs}ms). ` +
					`Check DISPLAY/WSLg/Xvfb settings or launch connectiq manually.${portHint}`,
			);
		}

		await sleep(GUI_READY_GRACE_MS);
		return true;
	};

	return { ensureRunning, stop, stopIfSpawned };
};
