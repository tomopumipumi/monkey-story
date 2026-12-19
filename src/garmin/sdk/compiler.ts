import fs from "node:fs";
import path from "node:path";
import { runSdkProcess } from "./process";
import type { CompileOptions } from "./types";

const MAX_PERMISSION_RETRIES = 5;

const UNSUPPORTED_PERMISSION_PATTERNS: readonly RegExp[] = [
	/The\s+['"]([A-Za-z0-9_]+)['"]\s+permission\s+(?:is\s+(?:not\s+(?:supported|available|valid|allowed|permitted)|unsupported)|requires\s+API\s+level)/gi,
	/(?:Invalid\s+permission|Permission)\s*:?\s*['"]([A-Za-z0-9_]+)['"](?:\s+(?:is\s+(?:not\s+(?:supported|available|valid|allowed|permitted)|invalid|unsupported)|cannot\s+be\s+used|requires\s+API\s+level)|\s+for\s+(?:device|product)\s+['"][^'"]+['"])/gi,
];

const extractUnsupportedPermissions = (output: string): readonly string[] => {
	const found = new Set<string>();
	for (const pattern of UNSUPPORTED_PERMISSION_PATTERNS) {
		pattern.lastIndex = 0;
		for (const match of output.matchAll(pattern)) {
			const perm = match[1]?.trim();
			if (perm) found.add(perm);
		}
	}
	return [...found];
};

const removePermissionsFromXml = (
	xml: string,
	targets: ReadonlySet<string>,
): { readonly xml: string; readonly removed: readonly string[] } => {
	const removed: string[] = [];
	const seen = new Set<string>();

	const nextXml = xml.replace(
		/(<!--[\s\S]*?-->)|([ \t]*<iq:uses-permission\b[^>]*\bid="([^"]+)"[^>]*?(?:\/>|>\s*<\/iq:uses-permission>)[ \t]*\r?\n?)/g,
		(
			fullMatch,
			comment: string | undefined,
			tagBlock: string | undefined,
			id: string | undefined,
		) => {
			if (comment !== undefined || tagBlock === undefined || id === undefined) {
				return fullMatch;
			}
			if (!targets.has(id)) {
				return fullMatch;
			}
			if (!seen.has(id)) {
				seen.add(id);
				removed.push(id);
			}
			return "";
		},
	);

	return { xml: nextXml, removed };
};

const resolveManifestPathFromJungle = (junglePath: string): string => {
	const jungleDir = path.dirname(junglePath);
	if (fs.existsSync(junglePath)) {
		const content = fs.readFileSync(junglePath, "utf-8");
		const match = content.match(/^\s*project\.manifest\s*=\s*(.+)$/m);
		const raw = match?.[1]?.trim();
		if (raw) {
			return path.isAbsolute(raw) ? raw : path.resolve(jungleDir, raw);
		}
	}
	return path.join(jungleDir, "manifest.xml");
};

const writeTemporaryJungleAndManifest = (
	baseJunglePath: string,
	device: string,
	patchedManifestXml: string,
): { readonly tempJunglePath: string; readonly tempManifestPath: string } => {
	const safeDevice = device.replace(/[^a-zA-Z0-9_-]/g, "_");
	const jungleDir = path.dirname(baseJunglePath);
	const tempManifestName = `manifest.retry-${safeDevice}.xml`;
	const tempManifestPath = path.join(jungleDir, tempManifestName);
	const tempJunglePath = path.join(
		jungleDir,
		`monkey-story.retry-${safeDevice}.jungle`,
	);

	const baseJungleContent = fs.readFileSync(baseJunglePath, "utf-8");
	const hasManifestLine = /^\s*project\.manifest\s*=/m.test(baseJungleContent);
	const patchedJungleContent = hasManifestLine
		? baseJungleContent.replace(
				/^\s*project\.manifest\s*=.*$/gm,
				`project.manifest = ${tempManifestName}`,
			)
		: `project.manifest = ${tempManifestName}\n${baseJungleContent}`;

	fs.writeFileSync(tempManifestPath, patchedManifestXml, "utf-8");
	fs.writeFileSync(tempJunglePath, patchedJungleContent, "utf-8");

	return { tempJunglePath, tempManifestPath };
};

const cleanupFiles = (paths: readonly string[]): void => {
	for (const filePath of paths) {
		try {
			fs.rmSync(filePath, { force: true });
		} catch {
			// ignore cleanup errors
		}
	}
};

const buildCompileArgs = (
	options: CompileOptions,
	junglePath: string,
): readonly string[] => [
	"-l",
	String(options.typecheckLevel ?? 3),
	"-d",
	options.device,
	"-y",
	options.developerKey,
	"-f",
	junglePath,
	"-o",
	options.outputPath,
	...(options.warnings ? ["-w"] : []),
];

export const compileStories = async (
	options: CompileOptions,
): Promise<void> => {
	if (!fs.existsSync(options.developerKey)) {
		throw new Error(
			`[monkey-story] Developer key not found at "${options.developerKey}".\n` +
				`Set GARMIN_KEY_PATH, pass --key <path>, or configure "developerKey" in monkey-story.config.json.`,
		);
	}

	fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });

	const retryEnabled = options.retryOnUnsupportedPermissions !== false;
	const baseManifestPath = resolveManifestPathFromJungle(options.junglePath);
	const removedSoFar = new Set<string>();
	const tempFiles: string[] = [];

	let currentJunglePath = options.junglePath;
	let currentManifestXml =
		retryEnabled && fs.existsSync(baseManifestPath)
			? fs.readFileSync(baseManifestPath, "utf-8")
			: undefined;

	try {
		for (let attempt = 0; attempt <= MAX_PERMISSION_RETRIES; attempt++) {
			const { code, output } = await runSdkProcess(
				options.sdkBin,
				"monkeyc",
				buildCompileArgs(options, currentJunglePath),
			);

			if (code === 0) {
				if (removedSoFar.size > 0) {
					options.onLog?.(
						`[monkey-story] Built "${options.device}" without unsupported permission(s): ${[...removedSoFar].join(", ")}`,
					);
				}
				return;
			}

			if (
				!retryEnabled ||
				currentManifestXml === undefined ||
				attempt === MAX_PERMISSION_RETRIES ||
				!fs.existsSync(options.junglePath)
			) {
				throw new Error(
					`[monkey-story] monkeyc failed (exit ${code}):\n${output}`,
				);
			}

			const candidates = extractUnsupportedPermissions(output).filter(
				(perm) => !removedSoFar.has(perm),
			);
			if (candidates.length === 0) {
				const note =
					removedSoFar.size > 0
						? `\n(Already retried without unsupported permission(s): ${[...removedSoFar].join(", ")})`
						: "";
				throw new Error(
					`[monkey-story] monkeyc failed (exit ${code}):\n${output}${note}`,
				);
			}

			const { xml: patchedXml, removed } = removePermissionsFromXml(
				currentManifestXml,
				new Set(candidates),
			);
			if (removed.length === 0) {
				throw new Error(
					`[monkey-story] monkeyc failed (exit ${code}):\n${output}`,
				);
			}

			for (const perm of removed) {
				removedSoFar.add(perm);
			}
			currentManifestXml = patchedXml;

			options.onLog?.(
				`[monkey-story] Unsupported permission(s) for "${options.device}" detected (${removed.join(", ")}). Retrying without them...`,
			);

			const { tempJunglePath, tempManifestPath } =
				writeTemporaryJungleAndManifest(
					options.junglePath,
					options.device,
					patchedXml,
				);
			if (!tempFiles.includes(tempManifestPath)) {
				tempFiles.push(tempManifestPath);
			}
			if (!tempFiles.includes(tempJunglePath)) {
				tempFiles.push(tempJunglePath);
			}
			currentJunglePath = tempJunglePath;
		}
	} finally {
		cleanupFiles(tempFiles);
	}
};
