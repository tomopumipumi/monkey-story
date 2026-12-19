import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

const CLEAN_TARGETS = Object.freeze([
	"dist",
	"report-ui/dist",
	"examples/basic-watch-app/.monkey-story",
	"examples/basic-watch-app/monkey-story-dist",
	"examples/basic-watch-app/bin",
]);

const CACHE_TARGETS = Object.freeze(["report-ui/.angular"]);

const resolveTargets = (argv) =>
	argv.includes("--all")
		? [...CLEAN_TARGETS, ...CACHE_TARGETS]
		: [...CLEAN_TARGETS];

const toSafeTarget = (rootDir) => (relPath) => {
	const fullPath = path.resolve(rootDir, relPath);
	const relative = path.relative(rootDir, fullPath);
	const isOutsideRoot =
		relative === "" || relative.startsWith("..") || path.isAbsolute(relative);

	if (isOutsideRoot) {
		throw new Error(
			`[clean] Refusing to remove path outside root: "${relPath}"`,
		);
	}

	return Object.freeze({ relPath, fullPath });
};

const pathExists = (fullPath) =>
	fs
		.access(fullPath)
		.then(() => true)
		.catch(() => false);

const removeTarget = async ({ relPath, fullPath }) => {
	if (!(await pathExists(fullPath))) {
		return { relPath, status: "skipped" };
	}

	try {
		await fs.rm(fullPath, { recursive: true, force: true });
		return { relPath, status: "removed" };
	} catch (error) {
		return {
			relPath,
			status: "failed",
			reason: error instanceof Error ? error.message : String(error),
		};
	}
};

const formatResultLine = ({ relPath, status, reason }) => {
	if (status === "removed") return `  [removed] ${relPath}`;
	if (status === "skipped") return `  [skipped] ${relPath}`;
	return `  [failed]  ${relPath} (${reason})`;
};

const formatReport = (results) => {
	const removedCount = results.filter((r) => r.status === "removed").length;
	const failedCount = results.filter((r) => r.status === "failed").length;
	const header = `[clean] Done: ${removedCount} removed, ${results.length - removedCount - failedCount} skipped, ${failedCount} failed`;

	return [header, ...results.map(formatResultLine)].join("\n");
};

const main = async (argv) => {
	const targets = resolveTargets(argv).map(toSafeTarget(ROOT_DIR));
	const results = await Promise.all(targets.map(removeTarget));

	console.log(formatReport(results));

	if (results.some((r) => r.status === "failed")) {
		process.exitCode = 1;
	}
};

main(process.argv.slice(2)).catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
