import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import type { CaptureDisplayMode } from "../../config";
import { hasExecutableInPath } from "../screenCapture";
import { terminateProcessTree } from "../sdk";

export type ResolvedDisplayMode = "gui" | "xvfb";

export interface CreateDisplaySessionOptions {
	readonly onLog?: (message: string) => void;
	readonly screenSpec?: string;
}

export interface DisplaySession {
	readonly mode: ResolvedDisplayMode;
	readonly display?: string;
	readonly env: NodeJS.ProcessEnv;
	readonly summary: string;
	readonly isWslg: boolean;
	readonly dispose: () => Promise<void>;
}

const DEFAULT_XVFB_SCREEN = "1280x1024x24";
const XVFB_START_TIMEOUT_MS = 5_000;
const XVFB_DISPLAY_MIN = 99;
const XVFB_DISPLAY_MAX = 199;
const X11_TCP_BASE_PORT = 6000;
const WM_READY_GRACE_MS = 250;

const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));

const detectWslg = (env: NodeJS.ProcessEnv = process.env): boolean =>
	process.platform === "linux" &&
	(Boolean(env.WSL_DISTRO_NAME) ||
		Boolean(env.WSL_INTEROP) ||
		fs.existsSync("/mnt/wslg"));

const buildX11Env = (
	baseEnv: NodeJS.ProcessEnv,
	display: string,
): NodeJS.ProcessEnv => {
	const next: NodeJS.ProcessEnv = {
		...baseEnv,
		DISPLAY: display,
		GDK_BACKEND: "x11",
	};
	delete next.WAYLAND_DISPLAY;
	return next;
};

const canWriteX11UnixDir = (): boolean => {
	const dir = "/tmp/.X11-unix";
	if (fs.existsSync(dir)) {
		try {
			fs.accessSync(dir, fs.constants.W_OK | fs.constants.X_OK);
			return true;
		} catch {
			return false;
		}
	}
	try {
		fs.accessSync("/tmp", fs.constants.W_OK | fs.constants.X_OK);
		return true;
	} catch {
		return false;
	}
};

const isTcpPortOpen = (
	port: number,
	host = "127.0.0.1",
	timeoutMs = 150,
): Promise<boolean> =>
	new Promise((resolve) => {
		const socket = new net.Socket();
		const done = (open: boolean): void => {
			socket.removeAllListeners();
			socket.destroy();
			resolve(open);
		};
		socket.setTimeout(timeoutMs);
		socket.once("connect", () => done(true));
		socket.once("timeout", () => done(false));
		socket.once("error", () => done(false));
		socket.connect(port, host);
	});

const findAvailableDisplayNumber = async (useTcp: boolean): Promise<number> => {
	for (let n = XVFB_DISPLAY_MIN; n <= XVFB_DISPLAY_MAX; n++) {
		const lockPath = `/tmp/.X${n}-lock`;
		if (fs.existsSync(lockPath)) continue;

		if (useTcp) {
			if (!(await isTcpPortOpen(X11_TCP_BASE_PORT + n))) {
				return n;
			}
		} else if (!fs.existsSync(`/tmp/.X11-unix/X${n}`)) {
			return n;
		}
	}
	throw new Error(
		`[monkey-story] Could not find an available Xvfb display number (${XVFB_DISPLAY_MIN}..${XVFB_DISPLAY_MAX}).`,
	);
};

const assertXvfbInstalled = (): void => {
	if (hasExecutableInPath("Xvfb")) return;

	throw new Error(
		`[monkey-story] Missing required tool "Xvfb" for headless/xvfb display mode.\n` +
			`Install Xvfb (and optionally openbox for stable window management):\n` +
			`  - Debian/Ubuntu : sudo apt-get update && sudo apt-get install -y xvfb openbox\n` +
			`  - Fedora/RHEL   : sudo dnf install -y xorg-x11-server-Xvfb openbox\n` +
			`  - Arch Linux    : sudo pacman -S xorg-server-xvfb openbox`,
	);
};

const waitForXvfbReady = (
	proc: ChildProcess,
	displayNum: number,
	useTcp: boolean,
	getStderr: () => string,
	timeoutMs: number = XVFB_START_TIMEOUT_MS,
): Promise<void> =>
	new Promise((resolve, reject) => {
		const socketPath = `/tmp/.X11-unix/X${displayNum}`;
		const tcpPort = X11_TCP_BASE_PORT + displayNum;
		const targetDesc = useTcp
			? `TCP port 127.0.0.1:${tcpPort}`
			: `socket "${socketPath}"`;
		const deadline = Date.now() + timeoutMs;
		let done = false;
		let timer: NodeJS.Timeout | undefined;

		const finish = (err?: Error): void => {
			if (done) return;
			done = true;
			if (timer) clearTimeout(timer);
			proc.off("error", onError);
			proc.off("exit", onExit);
			if (err) reject(err);
			else resolve();
		};

		const onError = (err: Error): void => {
			finish(new Error(`[monkey-story] Failed to start Xvfb: ${err.message}`));
		};

		const onExit = (
			code: number | null,
			signal: NodeJS.Signals | null,
		): void => {
			const detail = getStderr().trim();
			finish(
				new Error(
					`[monkey-story] Xvfb exited prematurely (code=${code}, signal=${signal})${detail ? `: ${detail}` : ""}`,
				),
			);
		};

		proc.once("error", onError);
		proc.once("exit", onExit);

		const poll = async (): Promise<void> => {
			if (done) return;
			const ready = useTcp
				? await isTcpPortOpen(tcpPort)
				: fs.existsSync(socketPath);
			if (done) return;
			if (ready) {
				finish();
				return;
			}
			if (Date.now() >= deadline) {
				const detail = getStderr().trim();
				finish(
					new Error(
						`[monkey-story] Timed out waiting for Xvfb ${targetDesc} (${timeoutMs}ms)${detail ? `: ${detail}` : ""}`,
					),
				);
				return;
			}
			timer = setTimeout(() => void poll(), 50);
		};

		void poll();
	});

const startXvfbSession = async (
	options: CreateDisplaySessionOptions,
	isWslg: boolean,
): Promise<DisplaySession> => {
	assertXvfbInstalled();

	const useTcp = !canWriteX11UnixDir();
	const displayNum = await findAvailableDisplayNumber(useTcp);
	const serverDisplayArg = `:${displayNum}`;
	const clientDisplay = useTcp ? `127.0.0.1:${displayNum}` : serverDisplayArg;
	const screenSpec = options.screenSpec ?? DEFAULT_XVFB_SCREEN;

	if (useTcp) {
		options.onLog?.(
			`[monkey-story] Note: /tmp/.X11-unix is not writable; starting Xvfb over local TCP (${clientDisplay}).`,
		);
	}

	const transportArgs = useTcp
		? ["-nolisten", "local", "-listen", "tcp"]
		: ["-nolisten", "tcp"];

	let xvfbStderr = "";
	const xvfbProc = spawn(
		"Xvfb",
		[
			serverDisplayArg,
			"-screen",
			"0",
			screenSpec,
			...transportArgs,
			"-ac",
			"+extension",
			"GLX",
			"+render",
			"-noreset",
		],
		{
			detached: true,
			stdio: ["ignore", "ignore", "pipe"],
		},
	);
	xvfbProc.stderr?.setEncoding("utf8");
	xvfbProc.stderr?.on("data", (chunk: string) => {
		xvfbStderr += chunk;
	});

	try {
		await waitForXvfbReady(xvfbProc, displayNum, useTcp, () => xvfbStderr);
	} catch (err) {
		await terminateProcessTree(xvfbProc);
		throw err;
	}

	const env = buildX11Env(process.env, clientDisplay);
	let wmProc: ChildProcess | null = null;
	let wmName: string | undefined;

	if (hasExecutableInPath("openbox", env.PATH)) {
		wmName = "openbox";
		wmProc = spawn("openbox", [], {
			detached: true,
			stdio: "ignore",
			env,
		});
		wmProc.on("error", () => {
			wmProc = null;
		});
		await sleep(WM_READY_GRACE_MS);
	} else {
		options.onLog?.(
			`[monkey-story] Note: "openbox" not found; running Xvfb without a window manager. Install "openbox" if simulator rendering or window sizing is unstable.`,
		);
	}

	let disposed = false;

	const onProcessExit = (): void => {
		if (disposed) return;
		disposed = true;
		for (const proc of [wmProc, xvfbProc]) {
			if (proc?.pid !== undefined && proc.exitCode === null) {
				try {
					process.kill(-proc.pid, "SIGTERM");
				} catch {
					try {
						proc.kill("SIGTERM");
					} catch {
						// ignore
					}
				}
			}
		}
	};

	process.once("exit", onProcessExit);

	const dispose = async (): Promise<void> => {
		if (disposed) return;
		disposed = true;
		process.off("exit", onProcessExit);
		if (wmProc) {
			const proc = wmProc;
			wmProc = null;
			await terminateProcessTree(proc);
		}
		await terminateProcessTree(xvfbProc);
	};

	const detailParts = [
		clientDisplay,
		"headless",
		...(useTcp ? ["tcp"] : []),
		...(wmName ? [`wm=${wmName}`] : []),
	];

	return {
		mode: "xvfb",
		display: clientDisplay,
		env,
		summary: `xvfb (${detailParts.join(", ")})`,
		isWslg,
		dispose,
	};
};

export const createDisplaySession = async (
	requestedMode: CaptureDisplayMode = "auto",
	options: CreateDisplaySessionOptions = {},
): Promise<DisplaySession> => {
	if (process.platform !== "linux") {
		if (requestedMode === "xvfb") {
			throw new Error(
				`[monkey-story] Display mode "xvfb" (--headless) is only supported on Linux (current platform: ${process.platform}).`,
			);
		}
		return {
			mode: "gui",
			env: process.env,
			summary: `gui (${process.platform})`,
			isWslg: false,
			dispose: async () => {},
		};
	}

	const isWslg = detectWslg(process.env);
	const existingDisplay = process.env.DISPLAY?.trim();

	if (requestedMode === "xvfb") {
		return startXvfbSession(options, isWslg);
	}

	if (requestedMode === "gui") {
		if (!existingDisplay) {
			throw new Error(
				`[monkey-story] Display mode is "gui", but DISPLAY is not set.\n` +
					`Set DISPLAY to use an existing X11/WSLg display, or run with "--headless" (or "capture.display": "xvfb" / "auto").`,
			);
		}
		return {
			mode: "gui",
			display: existingDisplay,
			env: buildX11Env(process.env, existingDisplay),
			summary: isWslg
				? `gui (DISPLAY=${existingDisplay}, WSLg detected)`
				: `gui (DISPLAY=${existingDisplay})`,
			isWslg,
			dispose: async () => {},
		};
	}

	// requestedMode === "auto"
	if (existingDisplay) {
		return {
			mode: "gui",
			display: existingDisplay,
			env: buildX11Env(process.env, existingDisplay),
			summary: isWslg
				? `gui (DISPLAY=${existingDisplay}, WSLg detected)`
				: `gui (DISPLAY=${existingDisplay})`,
			isWslg,
			dispose: async () => {},
		};
	}

	return startXvfbSession(options, isWslg);
};
