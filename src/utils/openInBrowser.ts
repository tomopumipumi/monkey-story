import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const isWsl = (): boolean =>
	process.platform === "linux" &&
	(Boolean(process.env.WSL_DISTRO_NAME) || Boolean(process.env.WSL_INTEROP));

const trySpawnDetached = (
	command: string,
	args: readonly string[],
): Promise<boolean> =>
	new Promise((resolve) => {
		const child = spawn(command, [...args], {
			detached: true,
			stdio: "ignore",
			windowsHide: true,
		});

		child.once("error", () => resolve(false));
		child.once("spawn", () => {
			child.unref();
			resolve(true);
		});
	});

export const openInBrowser = async (targetPath: string): Promise<boolean> => {
	if (process.platform === "win32") {
		return trySpawnDetached(process.env.ComSpec ?? "cmd.exe", [
			"/d",
			"/c",
			"start",
			"",
			targetPath,
		]);
	}

	if (process.platform === "darwin") {
		return trySpawnDetached("open", [targetPath]);
	}

	if (isWsl()) {
		try {
			const { stdout } = await execFileAsync("wslpath", ["-w", targetPath]);
			const winPath = stdout.trim();
			if (winPath && (await trySpawnDetached("explorer.exe", [winPath]))) {
				return true;
			}
		} catch {}
	}

	if (await trySpawnDetached("xdg-open", [targetPath])) {
		return true;
	}

	console.log(
		`[monkey-story] Could not auto-open browser in this environment. Open manually: ${targetPath}`,
	);
	return false;
};
