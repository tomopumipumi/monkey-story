import net from "node:net";

const SIMULATOR_PORTS = [1234, 1235, 1236, 1237, 1238] as const;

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

export const isSimulatorRunning = async (): Promise<boolean> => {
	const results = await Promise.all(
		SIMULATOR_PORTS.map((port) => isPortOpen(port)),
	);
	return results.some(Boolean);
};
