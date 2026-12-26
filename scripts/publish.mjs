import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const isWindows = process.platform === "win32";
const isDryRun = process.argv.includes("--dry-run");
const skipGitCheck = process.argv.includes("--skip-git-check");

const REQUIRED_FILES = [
	"package.json",
	"README.md",
	"LICENSE",
	"monkey-story.schema.json",
	"dist/cli.js",
	"dist/index.js",
	"dist/index.d.ts",
	"dist/report-template/index.html",
	"templates/capture/StoryCaptureRunner.mc",
	"templates/core/MonkeyStoryApp.mc",
];

const resolveCmd = (cmd) => (isWindows ? `${cmd}.cmd` : cmd);

const runCapture = (cmd, args) =>
	spawnSync(resolveCmd(cmd), args, {
		cwd: rootDir,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});

const runInherit = (cmd, args) => {
	const result = spawnSync(resolveCmd(cmd), args, {
		cwd: rootDir,
		stdio: "inherit",
	});
	if (result.error) {
		throw result.error;
	}
	if (result.status !== 0) {
		throw new Error(
			`Command failed (exit ${result.status}): ${cmd} ${args.join(" ")}`,
		);
	}
};

const readPackageJson = () => {
	const raw = fs.readFileSync(path.join(rootDir, "package.json"), "utf8");
	return JSON.parse(raw);
};

const checkGitStatus = () => {
	if (skipGitCheck) return;
	const status = spawnSync("git", ["status", "--porcelain"], {
		cwd: rootDir,
		encoding: "utf8",
	});
	if (status.status !== 0) {
		throw new Error("Failed to run git status.");
	}
	if (status.stdout.trim().length > 0) {
		throw new Error(
			"Working tree has uncommitted changes. Commit or stash them before publishing (or pass --skip-git-check).",
		);
	}
};

const verifyCliVersion = (expectedVersion) => {
	const res = spawnSync(
		process.execPath,
		[path.join(rootDir, "dist", "cli.js"), "--version"],
		{ cwd: rootDir, encoding: "utf8" },
	);
	if (res.status !== 0) {
		throw new Error(`Failed to run dist/cli.js --version:\n${res.stderr}`);
	}
	const actual = res.stdout.trim();
	if (!actual.includes(expectedVersion)) {
		throw new Error(
			`CLI version mismatch: expected "${expectedVersion}", got "${actual}"`,
		);
	}
	console.log(`[publish] Verified CLI version: ${actual}`);
};

const verifyPackContents = () => {
	const res = runCapture("npm", ["pack", "--dry-run", "--json"]);
	if (res.status !== 0) {
		throw new Error(`npm pack --dry-run failed:\n${res.stderr || res.stdout}`);
	}

	const parsed = JSON.parse(res.stdout);
	const packInfo = Array.isArray(parsed) ? parsed[0] : parsed;
	const filePaths = new Set((packInfo.files ?? []).map((f) => f.path));

	const missing = REQUIRED_FILES.filter((file) => !filePaths.has(file));
	if (missing.length > 0) {
		throw new Error(
			`Missing required file(s) in package tarball:\n  - ${missing.join("\n  - ")}`,
		);
	}

	const templateCount = [...filePaths].filter(
		(p) => p.startsWith("templates/") && p.endsWith(".mc"),
	).length;
	if (templateCount === 0) {
		throw new Error("No .mc files found under templates/ in package tarball.");
	}

	const unexpectedTgz = [...filePaths].filter((p) => p.endsWith(".tgz"));
	if (unexpectedTgz.length > 0) {
		throw new Error(
			`Unexpected tarball file(s) included:\n  - ${unexpectedTgz.join("\n  - ")}`,
		);
	}

	const sizeKb = (packInfo.size / 1024).toFixed(1);
	console.log(
		`[publish] Tarball OK: ${packInfo.entryCount} files (${sizeKb} kB, templates: ${templateCount})`,
	);
	return packInfo;
};

const ensureNpmLogin = () => {
	const whoami = runCapture("npm", ["whoami"]);
	if (whoami.status === 0 && whoami.stdout.trim()) {
		const user = whoami.stdout.trim();
		console.log(`[publish] Logged in to npm as: ${user}`);
		return user;
	}

	console.log("[publish] Not logged in to npm. Starting interactive login...");
	runInherit("npm", ["login"]);

	const after = runCapture("npm", ["whoami"]);
	if (after.status !== 0 || !after.stdout.trim()) {
		throw new Error("npm login did not succeed.");
	}
	const user = after.stdout.trim();
	console.log(`[publish] Logged in to npm as: ${user}`);
	return user;
};

const checkNotAlreadyPublished = (name, version) => {
	const res = runCapture("npm", ["view", `${name}@${version}`, "version"]);
	if (res.status === 0 && res.stdout.trim() === version) {
		throw new Error(
			`${name}@${version} is already published on npm. Bump "version" in package.json first.`,
		);
	}
};

const confirm = async (message) => {
	const rl = readline.createInterface({
		input: process.stdin,
		output: process.stdout,
	});
	try {
		const answer = (await rl.question(`${message} (y/N): `)).trim();
		return answer.toLowerCase() === "y";
	} finally {
		rl.close();
	}
};

const main = async () => {
	const pkg = readPackageJson();
	console.log(
		`[publish] Preparing ${pkg.name}@${pkg.version}${isDryRun ? " (DRY RUN)" : ""}...`,
	);

	checkGitStatus();

	console.log("[publish] Running pnpm check...");
	runInherit("pnpm", ["check"]);

	verifyCliVersion(pkg.version);
	verifyPackContents();

	const user = ensureNpmLogin();
	checkNotAlreadyPublished(pkg.name, pkg.version);

	if (isDryRun) {
		console.log("[publish] Dry run succeeded. No package was published.");
		return;
	}

	const ok = await confirm(
		`\nPublish ${pkg.name}@${pkg.version} to npm as "${user}"?`,
	);
	if (!ok) {
		console.log("[publish] Cancelled.");
		return;
	}

	runInherit("pnpm", ["publish", "--no-git-checks"]);

	console.log(`\n[publish] Published ${pkg.name}@${pkg.version}!`);
	console.log(
		`[publish] If you haven't tagged this release yet:\n  git tag v${pkg.version} && git push origin v${pkg.version}`,
	);
};

main().catch((err) => {
	console.error(
		`\n[publish] Error: ${err instanceof Error ? err.message : err}`,
	);
	process.exit(1);
});
