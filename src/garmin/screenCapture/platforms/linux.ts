import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { assertPngCreated } from "../common";

const execFileAsync = promisify(execFile);

const XDOTOOL_QUERIES: readonly (readonly string[])[] = [
	["search", "--onlyvisible", "--class", "^simulator$"],
	["search", "--onlyvisible", "--class", "simulator"],
	["search", "--class", "^simulator$"],
	["search", "--onlyvisible", "--name", "^Connect IQ Device Simulator"],
	["search", "--onlyvisible", "--name", "^Connect IQ"],
	["search", "--name", "^Connect IQ Device Simulator"],
];

const getLinuxWindowArea = async (
	windowId: string,
	env: NodeJS.ProcessEnv,
): Promise<number> => {
	try {
		const { stdout } = await execFileAsync(
			"xdotool",
			["getwindowgeometry", "--shell", windowId],
			{ env },
		);
		const width = Number(stdout.match(/^WIDTH=(\d+)/m)?.[1] ?? 0);
		const height = Number(stdout.match(/^HEIGHT=(\d+)/m)?.[1] ?? 0);
		return width > 100 && height > 100 ? width * height : 0;
	} catch {
		return 0;
	}
};

const findLinuxSimulatorWindowId = async (
	env: NodeJS.ProcessEnv,
): Promise<string | undefined> => {
	const candidateIds = new Set<string>();
	for (const args of XDOTOOL_QUERIES) {
		try {
			const { stdout } = await execFileAsync("xdotool", [...args], { env });
			for (const line of stdout.split(/\r?\n/)) {
				const id = line.trim();
				if (id) candidateIds.add(id);
			}
			if (candidateIds.size > 0) break;
		} catch {
			// Fall back to the next search criteria.
		}
	}

	let bestId: string | undefined;
	let bestArea = 0;

	for (const id of candidateIds) {
		const area = await getLinuxWindowArea(id, env);
		if (area > bestArea) {
			bestArea = area;
			bestId = id;
		}
	}

	return bestId ?? [...candidateIds].at(-1);
};

export const captureLinuxSimulator = async (
	destPngPath: string,
	env: NodeJS.ProcessEnv = process.env,
): Promise<void> => {
	const detectedId = await findLinuxSimulatorWindowId(env);

	if (detectedId === undefined && env.WAYLAND_DISPLAY) {
		throw new Error(
			`[monkey-story] Connect IQ Simulator X11 window not found under Wayland/WSLg. ` +
				`Restart simulator with "GDK_BACKEND=x11" or run with "--headless".`,
		);
	}

	const windowId = detectedId ?? "root";

	try {
		await execFileAsync("import", ["-window", windowId, destPngPath], { env });
	} catch (err) {
		const detail = err instanceof Error ? err.message : String(err);
		throw new Error(
			`[monkey-story] Failed to capture Linux X11 window (id=${windowId}, DISPLAY=${env.DISPLAY ?? "unset"}). ` +
				`Install "xdotool" and "imagemagick" or run with "--headless". (${detail})`,
		);
	}

	assertPngCreated(destPngPath, "Verify DISPLAY and X11/Xvfb setup.");
};
