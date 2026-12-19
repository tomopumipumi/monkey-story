import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";

export type KeepAwakeBackend =
	"windows" | "wsl" | "macos" | "linux" | "container" | "unsupported";

export interface KeepAwakeSession {
	readonly active: boolean;
	readonly backend: KeepAwakeBackend;
	readonly stop: () => Promise<void>;
}

const KEEP_AWAKE_PS1 = `
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class MonkeyStoryKeepAwake {
    private const uint ES_CONTINUOUS = 0x80000000u;
    private const uint ES_SYSTEM_REQUIRED = 0x00000001u;
    private const uint ES_DISPLAY_REQUIRED = 0x00000002u;

    [DllImport("kernel32.dll")]
    private static extern uint SetThreadExecutionState(uint esFlags);

    public static void Enable() {
        SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED);
    }

    public static void Disable() {
        SetThreadExecutionState(ES_CONTINUOUS);
    }
}
"@

[MonkeyStoryKeepAwake]::Enable()
try {
    while (($line = [Console]::In.ReadLine()) -ne $null) {
        if ($line -eq "EXIT") { break }
    }
} finally {
    [MonkeyStoryKeepAwake]::Disable()
}
`;

const isRunningInContainer = (
	platform: NodeJS.Platform = process.platform,
): boolean => {
	if (platform !== "linux") return false;
	if (fs.existsSync("/.dockerenv") || fs.existsSync("/run/.containerenv")) {
		return true;
	}
	try {
		const cgroup = fs.readFileSync("/proc/1/cgroup", "utf-8");
		return /docker|containerd|kubepods|podman/i.test(cgroup);
	} catch {
		return false;
	}
};

const isWsl = (platform: NodeJS.Platform = process.platform): boolean =>
	platform === "linux" &&
	(Boolean(process.env.WSL_DISTRO_NAME) || Boolean(process.env.WSL_INTEROP));

const createNoopSession = (backend: KeepAwakeBackend): KeepAwakeSession => ({
	active: false,
	backend,
	stop: async () => {},
});

const waitProcessExit = (proc: ChildProcess, timeoutMs = 1500): Promise<void> =>
	new Promise((resolve) => {
		if (proc.exitCode !== null || proc.signalCode !== null) {
			resolve();
			return;
		}
		const timer = setTimeout(() => {
			try {
				proc.kill("SIGTERM");
			} catch {
				// ignore
			}
			resolve();
		}, timeoutMs);
		proc.once("close", () => {
			clearTimeout(timer);
			resolve();
		});
	});

const spawnManagedHelper = (
	backend: KeepAwakeBackend,
	command: string,
	args: readonly string[],
	gracefulStop: (proc: ChildProcess) => void,
): KeepAwakeSession => {
	let stopped = false;
	let proc: ChildProcess;

	try {
		proc = spawn(command, [...args], {
			stdio: ["pipe", "ignore", "ignore"],
			windowsHide: true,
		});
	} catch {
		return createNoopSession(backend);
	}

	proc.on("error", () => {
		// If a command is missing or Interop is disabled, ignore it rather than stopping the capture process.
	});

	const onProcessExit = (): void => {
		if (stopped) return;
		stopped = true;
		try {
			gracefulStop(proc);
		} catch {
			// ignore
		}
	};

	process.once("exit", onProcessExit);

	const stop = async (): Promise<void> => {
		if (stopped) return;
		stopped = true;
		process.off("exit", onProcessExit);
		try {
			gracefulStop(proc);
		} catch {
			// ignore
		}
		await waitProcessExit(proc);
	};

	return {
		active: true,
		backend,
		stop,
	};
};

export const startKeepAwake = (
	platform: NodeJS.Platform = process.platform,
): KeepAwakeSession => {
	if (isRunningInContainer(platform)) {
		return createNoopSession("container");
	}

	if (platform === "win32" || isWsl(platform)) {
		const backend: KeepAwakeBackend = platform === "win32" ? "windows" : "wsl";
		const encoded = Buffer.from(KEEP_AWAKE_PS1, "utf16le").toString("base64");
		return spawnManagedHelper(
			backend,
			"powershell.exe",
			["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
			(proc) => {
				if (proc.stdin?.writable) {
					proc.stdin.write("EXIT\n");
					proc.stdin.end();
				}
			},
		);
	}

	if (platform === "darwin") {
		return spawnManagedHelper(
			"macos",
			"caffeinate",
			["-dims", "-w", String(process.pid)],
			(proc) => {
				proc.kill("SIGTERM");
			},
		);
	}

	if (platform === "linux") {
		return spawnManagedHelper(
			"linux",
			"systemd-inhibit",
			[
				"--what=idle:sleep",
				"--who=monkey-story",
				"--why=Capturing Connect IQ stories",
				"cat",
			],
			(proc) => {
				if (proc.stdin?.writable) {
					proc.stdin.end();
				}
			},
		);
	}

	return createNoopSession("unsupported");
};
