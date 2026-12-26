import { execFile } from "node:child_process";
import net from "node:net";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const SIMULATOR_PORTS = [1234, 1235, 1236, 1237, 1238] as const;

const isPortOpen = (
	port: number,
	host = "127.0.0.1",
	timeoutMs = 300,
): Promise<boolean> =>
	new Promise((resolve) => {
		const socket = new net.Socket();

		const finish = (result: boolean): void => {
			socket.removeAllListeners();
			socket.destroy();
			resolve(result);
		};

		socket.setTimeout(timeoutMs);
		socket.once("connect", () => finish(true));
		socket.once("timeout", () => finish(false));
		socket.once("error", () => finish(false));
		socket.connect(port, host);
	});

export const hasSimulatorProcess = async (): Promise<boolean> => {
	try {
		if (process.platform === "win32") {
			const { stdout } = await execFileAsync(
				"tasklist",
				["/FI", "IMAGENAME eq simulator.exe", "/NH"],
				{ windowsHide: true },
			);
			return stdout.toLowerCase().includes("simulator.exe");
		}
		await execFileAsync("pgrep", ["-x", "simulator"]);
		return true;
	} catch {
		return false;
	}
};

export const getOpenSimulatorPorts = async (): Promise<readonly number[]> => {
	const results = await Promise.all(
		SIMULATOR_PORTS.map(async (port) =>
			(await isPortOpen(port)) ? port : null,
		),
	);
	return results.filter((port) => port !== null);
};

export const isSimulatorRunning = async (): Promise<boolean> => {
	if (!(await hasSimulatorProcess())) {
		return false;
	}
	const openPorts = await getOpenSimulatorPorts();
	return openPorts.length > 0;
};
