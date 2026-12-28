import fs from "node:fs";
import path from "node:path";
import { extractManifestDevices } from "../core/manifest";
import type {
	CaptureConfig,
	CaptureDisplayMode,
	MonkeyStoryConfig,
	ResolvedConfig,
	StoryDirectoryConfig,
	TypecheckLevel,
} from "./types";

const JUNGLE_TYPECHECK_MAP: Readonly<Record<string, TypecheckLevel>> = {
	off: 0,
	"0": 0,
	default: 1,
	gradual: 1,
	"1": 1,
	informative: 2,
	"2": 2,
	strict: 3,
	"3": 3,
};

const DEFAULT_CAPTURE_DISPLAY: CaptureDisplayMode = "auto";

const DEFAULT_CAPTURE_INCLUDE_SOURCE = true;
const DEFAULT_CAPTURE_KEEP_ANNOTATIONS = false;

const isCaptureDisplayMode = (value: unknown): value is CaptureDisplayMode =>
	value === "auto" || value === "gui" || value === "xvfb";

interface JungleConfig {
	readonly sourcePaths?: string[];
	readonly resourcePaths?: string[];
	readonly typecheckLevel?: TypecheckLevel;
}

export interface CliOverrides {
	readonly device?: string;
	readonly developerKey?: string;
	readonly typecheckLevel?: TypecheckLevel;
}

export const CONFIG_FILENAME = "monkey-story.config.json";

const DEFAULT_STORIES: readonly string[] = ["source/**/*.stories.mc"];
const DEFAULT_FILES_PATTERN = "**/*.stories.mc";
const DEFAULT_MANIFEST = "manifest.xml";
const DEFAULT_JUNGLE = "monkey.jungle";
const DEFAULT_DEVICE = "venu3";
const DEFAULT_OUT_DIR = ".monkey-story";
const DEFAULT_CAPTURE_DELAY_MS = 900;
const DEFAULT_CAPTURE_SETTLE_MS = 250;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const isTypecheckLevel = (value: unknown): value is TypecheckLevel =>
	value === 0 || value === 1 || value === 2 || value === 3;

const isPositiveInt = (value: unknown): value is number =>
	typeof value === "number" && Number.isInteger(value) && value > 0;

const isValidStoryEntry = (
	entry: unknown,
): entry is string | StoryDirectoryConfig =>
	typeof entry === "string" ||
	(isPlainObject(entry) && typeof entry.directory === "string");

const validateCaptureConfig = (
	rawCapture: unknown,
	fullPath: string,
): CaptureConfig => {
	if (!isPlainObject(rawCapture)) {
		throw new Error(
			`[monkey-story] Invalid "capture" in "${fullPath}": expected an object.`,
		);
	}

	if (
		rawCapture.devices !== undefined &&
		(!Array.isArray(rawCapture.devices) ||
			!rawCapture.devices.every(
				(item): item is string =>
					typeof item === "string" && item.trim().length > 0,
			))
	) {
		throw new Error(
			`[monkey-story] Invalid "capture.devices" in "${fullPath}": expected an array of non-empty device ID strings.`,
		);
	}

	if (
		rawCapture.display !== undefined &&
		!isCaptureDisplayMode(rawCapture.display)
	) {
		throw new Error(
			`[monkey-story] Invalid "capture.display" in "${fullPath}": expected "auto", "gui", or "xvfb".`,
		);
	}

	for (const key of ["delayMs", "settleMs", "timeoutMs"] as const) {
		const val = rawCapture[key];
		if (val !== undefined && !isPositiveInt(val)) {
			throw new Error(
				`[monkey-story] Invalid "capture.${key}" in "${fullPath}": expected a positive integer (ms).`,
			);
		}
	}

	if (
		rawCapture.reportDir !== undefined &&
		(typeof rawCapture.reportDir !== "string" ||
			rawCapture.reportDir.trim().length === 0)
	) {
		throw new Error(
			`[monkey-story] Invalid "capture.reportDir" in "${fullPath}": expected a non-empty path string.`,
		);
	}

	if (
		rawCapture.includeSource !== undefined &&
		typeof rawCapture.includeSource !== "boolean"
	) {
		throw new Error(
			`[monkey-story] Invalid "capture.includeSource" in "${fullPath}": expected a boolean.`,
		);
	}

	if (
		rawCapture.keepAnnotations !== undefined &&
		typeof rawCapture.keepAnnotations !== "boolean"
	) {
		throw new Error(
			`[monkey-story] Invalid "capture.keepAnnotations" in "${fullPath}": expected a boolean.`,
		);
	}

	return rawCapture as CaptureConfig;
};

const validateUserConfig = (
	raw: unknown,
	fullPath: string,
): MonkeyStoryConfig => {
	if (!isPlainObject(raw)) {
		throw new Error(
			`[monkey-story] Invalid config in "${fullPath}": root value must be a JSON object.`,
		);
	}

	if (
		raw.typecheckLevel !== undefined &&
		!isTypecheckLevel(raw.typecheckLevel)
	) {
		throw new Error(
			`[monkey-story] Invalid "typecheckLevel" in "${fullPath}": expected 0, 1, 2, or 3.`,
		);
	}

	if (
		raw.junglePaths !== undefined &&
		(!Array.isArray(raw.junglePaths) ||
			!raw.junglePaths.every(
				(item): item is string =>
					typeof item === "string" && item.trim().length > 0,
			))
	) {
		throw new Error(
			`[monkey-story] Invalid "junglePaths" in "${fullPath}": expected an array of non-empty path strings.`,
		);
	}

	if (
		raw.stories !== undefined &&
		(!Array.isArray(raw.stories) || !raw.stories.every(isValidStoryEntry))
	) {
		throw new Error(
			`[monkey-story] Invalid "stories" in "${fullPath}": expected an array of glob strings or { "directory": string } objects.`,
		);
	}

	if (raw.autoTitle !== undefined) {
		if (!isPlainObject(raw.autoTitle)) {
			throw new Error(
				`[monkey-story] Invalid "autoTitle" in "${fullPath}": expected an object.`,
			);
		}
		const fmt = raw.autoTitle.segmentFormat;
		if (fmt !== undefined && fmt !== "as-is" && fmt !== "capitalize") {
			throw new Error(
				`[monkey-story] Invalid "autoTitle.segmentFormat" in "${fullPath}": expected "as-is" or "capitalize".`,
			);
		}
	}

	if (raw.capture !== undefined) {
		validateCaptureConfig(raw.capture, fullPath);
	}

	return raw as MonkeyStoryConfig;
};

const extractJungleValue = (
	content: string,
	key: string,
): string | undefined => {
	const pattern = new RegExp(
		`^\\s*${key.replace(".", "\\.")}\\s*=\\s*(.+)$`,
		"m",
	);
	return content.match(pattern)?.[1]?.trim();
};

const toPosixPath = (p: string): string => p.replace(/\\/g, "/");

const stripTrailingSlashes = (p: string): string => p.replace(/\/+$/, "");

const unquoteJunglePath = (raw: string): string =>
	raw.replace(/^["']|["']$/g, "");

const normalizeStoryEntry = (
	entry: string | StoryDirectoryConfig,
): StoryDirectoryConfig => {
	if (typeof entry !== "string") {
		return {
			directory: stripTrailingSlashes(toPosixPath(entry.directory)),
			files: entry.files ?? DEFAULT_FILES_PATTERN,
			titlePrefix: entry.titlePrefix,
		};
	}

	const normalized = toPosixPath(entry);
	const globIndex = normalized.search(/[*?[{]/);

	if (globIndex === -1) {
		return {
			directory: path.posix.dirname(normalized),
			files: path.posix.basename(normalized),
		};
	}

	const lastSlash = normalized.slice(0, globIndex).lastIndexOf("/");
	return {
		directory: lastSlash >= 0 ? normalized.slice(0, lastSlash) : ".",
		files: normalized.slice(lastSlash + 1),
	};
};

const normalizeStoryEntries = (
	entries?: readonly (string | StoryDirectoryConfig)[],
): StoryDirectoryConfig[] =>
	(entries ?? DEFAULT_STORIES).map(normalizeStoryEntry);

const normalizeDeviceList = (
	raw: readonly string[] | undefined,
): readonly string[] | undefined => {
	if (raw === undefined) return undefined;
	const unique = [...new Set(raw.map((id) => id.trim()).filter(Boolean))];
	return unique.length > 0 ? unique : undefined;
};

const extractAllJunglePaths = (
	content: string,
	key: string,
	jungleDir: string,
	cwd: string,
): string[] | undefined => {
	const pattern = new RegExp(
		`^\\s*${key.replace(".", "\\.")}\\s*=\\s*(.+)$`,
		"gm",
	);
	const paths = [...content.matchAll(pattern)]
		.flatMap((m) => (m[1] ?? "").split(";"))
		.map((s) => s.trim())
		.filter((s) => s.length > 0 && !s.startsWith("$("))
		.map((s) => {
			const clean = unquoteJunglePath(s);
			const abs = path.isAbsolute(clean)
				? clean
				: path.resolve(jungleDir, clean);
			return toPosixPath(path.relative(cwd, abs)) || ".";
		});

	return paths.length > 0 ? [...new Set(paths)] : undefined;
};

const parseJungleContent = (
	content: string,
	jungleDir: string,
	cwd: string,
): JungleConfig => {
	const rawTypecheck = extractJungleValue(
		content,
		"project.typecheck",
	)?.toLowerCase();
	return {
		sourcePaths: extractAllJunglePaths(
			content,
			"base.sourcePath",
			jungleDir,
			cwd,
		),
		resourcePaths: extractAllJunglePaths(
			content,
			"base.resourcePath",
			jungleDir,
			cwd,
		),
		typecheckLevel: rawTypecheck
			? JUNGLE_TYPECHECK_MAP[rawTypecheck]
			: undefined,
	};
};

const readFileIfExists = (filePath: string): string | undefined =>
	fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf-8") : undefined;

const detectFirstProductFromManifest = (
	manifestFullPath: string,
): string | undefined => {
	const xml = readFileIfExists(manifestFullPath);
	return xml ? extractManifestDevices(xml)[0] : undefined;
};

const loadJungleConfig = (
	cwd: string,
	junglePaths: readonly string[],
): JungleConfig => {
	const sourcePaths = new Set<string>();
	const resourcePaths = new Set<string>();
	let typecheckLevel: TypecheckLevel | undefined;

	for (const relOrAbs of junglePaths) {
		const fullPath = path.resolve(cwd, relOrAbs);
		const content = readFileIfExists(fullPath);
		if (content === undefined) continue;

		const parsed = parseJungleContent(content, path.dirname(fullPath), cwd);
		for (const p of parsed.sourcePaths ?? []) sourcePaths.add(p);
		for (const p of parsed.resourcePaths ?? []) resourcePaths.add(p);
		if (parsed.typecheckLevel !== undefined) {
			typecheckLevel = parsed.typecheckLevel;
		}
	}

	return {
		sourcePaths: sourcePaths.size > 0 ? [...sourcePaths] : undefined,
		resourcePaths: resourcePaths.size > 0 ? [...resourcePaths] : undefined,
		typecheckLevel,
	};
};

const loadUserConfig = (cwd: string): MonkeyStoryConfig => {
	const fullPath = path.join(cwd, CONFIG_FILENAME);
	if (!fs.existsSync(fullPath)) {
		return {};
	}

	let parsed: unknown;
	try {
		const raw = fs.readFileSync(fullPath, "utf-8").replace(/^\uFEFF/, "");
		parsed = JSON.parse(raw);
	} catch (err) {
		const detail = err instanceof Error ? err.message : String(err);
		throw new Error(`[monkey-story] Failed to parse "${fullPath}": ${detail}`);
	}

	return validateUserConfig(parsed, fullPath);
};

export const resolveConfig = (
	cwd: string = process.cwd(),
	overrides: CliOverrides = {},
): ResolvedConfig => {
	const user = loadUserConfig(cwd);
	const defaultJungleExists = fs.existsSync(path.join(cwd, DEFAULT_JUNGLE));
	const junglePaths =
		user.junglePaths !== undefined
			? user.junglePaths.map((p) => p.trim())
			: defaultJungleExists
				? [DEFAULT_JUNGLE]
				: [];

	const jungle = loadJungleConfig(cwd, junglePaths);

	const manifestPath = user.manifestPath ?? DEFAULT_MANIFEST;
	const manifestFullPath = path.resolve(cwd, manifestPath);

	return {
		cwd,
		stories: normalizeStoryEntries(user.stories),
		device:
			overrides.device ??
			user.device ??
			process.env.GARMIN_DEVICE ??
			detectFirstProductFromManifest(manifestFullPath) ??
			DEFAULT_DEVICE,
		developerKey:
			overrides.developerKey ??
			user.developerKey ??
			process.env.GARMIN_KEY_PATH,
		manifestPath,
		junglePaths,
		sourcePaths: user.sourcePaths ?? jungle.sourcePaths ?? ["source"],
		resourcePaths: user.resourcePaths ?? jungle.resourcePaths ?? ["resources"],
		outDir: user.outDir ?? DEFAULT_OUT_DIR,
		collapseSingleChildFolders: user.collapseSingleChildFolders ?? false,
		autoTitle: {
			dedupeDirectoryName: user.autoTitle?.dedupeDirectoryName ?? true,
			segmentFormat: user.autoTitle?.segmentFormat ?? "as-is",
		},
		capture: {
			devices: normalizeDeviceList(user.capture?.devices),
			display: user.capture?.display ?? DEFAULT_CAPTURE_DISPLAY,
			delayMs: user.capture?.delayMs ?? DEFAULT_CAPTURE_DELAY_MS,
			settleMs: user.capture?.settleMs ?? DEFAULT_CAPTURE_SETTLE_MS,
			timeoutMs: user.capture?.timeoutMs,
			reportDir: user.capture?.reportDir?.trim() || undefined,
			includeSource:
				user.capture?.includeSource ?? DEFAULT_CAPTURE_INCLUDE_SOURCE,
			keepAnnotations:
				user.capture?.keepAnnotations ?? DEFAULT_CAPTURE_KEEP_ANNOTATIONS,
		},
		typecheckLevel:
			overrides.typecheckLevel ??
			user.typecheckLevel ??
			jungle.typecheckLevel ??
			1,
		excludeAnnotations: (user.excludeAnnotations ?? []).filter(
			(ann) => ann !== "story",
		),
	};
};
