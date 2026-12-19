import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { assertPngCreated } from "../common";
import macWindowLookupJxa from "./macWindowLookup.jxa";

const execFileAsync = promisify(execFile);

export const captureMacSimulator = async (
	destPngPath: string,
): Promise<void> => {
	let windowId: string;
	try {
		const { stdout } = await execFileAsync("osascript", [
			"-l",
			"JavaScript",
			"-e",
			macWindowLookupJxa,
		]);
		windowId = stdout.trim();
	} catch (err) {
		const detail = err instanceof Error ? err.message : String(err);
		throw new Error(
			`[monkey-story] Failed to locate macOS Simulator window. Grant "Screen Recording" permission to your terminal/IDE in System Settings > Privacy & Security. (${detail})`,
		);
	}

	if (!/^\d+$/.test(windowId)) {
		throw new Error(
			`[monkey-story] Could not resolve macOS Simulator window ID: "${windowId}".`,
		);
	}

	await execFileAsync("screencapture", [
		"-x",
		"-o",
		"-l",
		windowId,
		destPngPath,
	]);
	assertPngCreated(
		destPngPath,
		'Grant "Screen Recording" permission to your terminal/IDE in System Settings > Privacy & Security.',
	);
};
