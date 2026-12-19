import fs from "node:fs";
import path from "node:path";

const REQUIRED_LINUX_CAPTURE_TOOLS = [
	{ command: "xdotool", pkg: "xdotool" },
	{ command: "import", pkg: "imagemagick" },
] as const;

export const hasExecutableInPath = (
	command: string,
	envPath: string | undefined = process.env.PATH,
): boolean => {
	if (!envPath) return false;
	return envPath
		.split(path.delimiter)
		.filter(Boolean)
		.some((dir) => {
			try {
				fs.accessSync(path.join(dir, command), fs.constants.X_OK);
				return true;
			} catch {
				return false;
			}
		});
};

export const assertSimulatorCaptureDependencies = (
	platform: NodeJS.Platform = process.platform,
	envPath: string | undefined = process.env.PATH,
): void => {
	if (platform !== "linux") return;

	const missing = REQUIRED_LINUX_CAPTURE_TOOLS.filter(
		(tool) => !hasExecutableInPath(tool.command, envPath),
	);
	if (missing.length === 0) return;

	const missingCmds = missing.map((t) => t.command).join(", ");
	const missingPkgs = [...new Set(missing.map((t) => t.pkg))].join(" ");

	throw new Error(
		`[monkey-story] Missing required Linux capture tool(s): ${missingCmds}.\n` +
			`Install them before running "monkey-story capture":\n` +
			`  - Debian/Ubuntu : sudo apt-get update && sudo apt-get install -y ${missingPkgs}\n` +
			`  - Fedora/RHEL   : sudo dnf install -y ${missingPkgs}\n` +
			`  - Arch Linux    : sudo pacman -S ${missingPkgs}\n` +
			`Or pass a custom screenshot command with "--capture-cmd <cmd>".`,
	);
};
