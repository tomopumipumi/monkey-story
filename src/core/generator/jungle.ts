import path from "node:path";
import type { ResolvedConfig, TypecheckLevel } from "../../config";
import type { OriginalJungleFile } from "./types";

const TYPECHECK_TO_JUNGLE: Readonly<Record<TypecheckLevel, string>> = {
	0: "off",
	1: "gradual",
	2: "informative",
	3: "strict",
};

const PATH_KEY_RE = /(?:^|\.)(?:sourcePath|resourcePath|barrelPath)$/;
const SOURCE_PATH_KEY_RE = /(?:^|\.)sourcePath$/;
const EXCLUDE_KEY_RE = /(?:^|\.)excludeAnnotations$/;
const BARREL_REF_VALUE_RE =
	/^\[.+\]$|^".+\.(?:barrel|jungle)"$|^[^;]+\.(?:barrel|jungle)$/i;

interface TransformedJungleLine {
	readonly line?: string;
	readonly projectPropKey?: string;
	readonly isBaseExclude?: boolean;
}

interface TransformedJungle {
	readonly lines: readonly string[];
	readonly extraProjectProps: ReadonlyMap<string, string>;
	readonly hasBaseExclude: boolean;
}

const normalizePosixPath = (p: string): string => p.replace(/\\/g, "/");

const toRelativePosix = (
	baseDir: string,
	generatedDir: string,
	rawPath: string,
): string => {
	const resolved = path.isAbsolute(rawPath)
		? rawPath
		: path.resolve(baseDir, rawPath);
	return normalizePosixPath(path.relative(generatedDir, resolved)) || ".";
};

const rewritePathToken = (
	token: string,
	baseDir: string,
	generatedDir: string,
): string => {
	if (token.startsWith("$(")) {
		return token;
	}
	if (token.startsWith("[") && token.endsWith("]")) {
		const inner = token.slice(1, -1).trim();
		return `[${toRelativePosix(baseDir, generatedDir, inner)}]`;
	}
	if (token.startsWith('"') && token.endsWith('"')) {
		const inner = token.slice(1, -1).trim();
		return `"${toRelativePosix(baseDir, generatedDir, inner)}"`;
	}
	return toRelativePosix(baseDir, generatedDir, token);
};

const rewritePathList = (
	value: string,
	baseDir: string,
	generatedDir: string,
): string =>
	value
		.split(";")
		.map((part) => part.trim())
		.filter(Boolean)
		.map((part) => rewritePathToken(part, baseDir, generatedDir))
		.join(";");

const ensureRunnerSourcePath = (rewritten: string): string => {
	const parts = rewritten
		.split(";")
		.map((part) => part.trim())
		.filter(Boolean);
	if (parts.includes(".") || parts.includes("$(base.sourcePath)")) {
		return parts.join(";");
	}
	return [...parts, "."].join(";");
};

const stripStoryAnnotation = (value: string): string | undefined => {
	const kept = value
		.split(/[;,]/)
		.map((part) => part.trim())
		.filter((part) => part.length > 0 && part !== "story");
	return kept.length > 0 ? kept.join(";") : undefined;
};

const transformJungleLine = (
	rawLine: string,
	combinedOriginal: string,
	_config: ResolvedConfig,
	jungleDir: string,
	generatedDir: string,
): TransformedJungleLine => {
	const trimmed = rawLine.trim();
	if (trimmed.length === 0 || trimmed.startsWith("#")) {
		return { line: rawLine };
	}

	const eqIndex = rawLine.indexOf("=");
	if (eqIndex === -1) {
		return { line: rawLine };
	}

	const key = rawLine.slice(0, eqIndex).trim();
	const value = rawLine.slice(eqIndex + 1).trim();

	if (key === "project.manifest" || key === "project.typecheck") {
		return {};
	}

	if (key.startsWith("project.")) {
		return { line: `${key} = ${value}`, projectPropKey: key };
	}

	if (PATH_KEY_RE.test(key)) {
		const rewritten = rewritePathList(value, jungleDir, generatedDir);
		const finalValue = SOURCE_PATH_KEY_RE.test(key)
			? ensureRunnerSourcePath(rewritten)
			: rewritten;
		return { line: `${key} = ${finalValue}` };
	}

	if (EXCLUDE_KEY_RE.test(key)) {
		const cleaned = stripStoryAnnotation(value);
		if (!cleaned) {
			return combinedOriginal.includes(`$(${key})`)
				? {
						line: `${key} =`,
						isBaseExclude: key === "base.excludeAnnotations",
					}
				: {};
		}
		return {
			line: `${key} = ${cleaned}`,
			isBaseExclude: key === "base.excludeAnnotations",
		};
	}

	if (BARREL_REF_VALUE_RE.test(value)) {
		return {
			line: `${key} = ${rewritePathList(value, jungleDir, generatedDir)}`,
		};
	}

	return { line: rawLine };
};

const transformJungleFiles = (
	jungleFiles: readonly OriginalJungleFile[],
	config: ResolvedConfig,
	generatedDir: string,
): TransformedJungle => {
	const combinedOriginal = jungleFiles.map((f) => f.content).join("\n");
	const lines: string[] = [];
	const extraProjectProps = new Map<string, string>();
	let hasBaseExclude = false;

	for (const [index, file] of jungleFiles.entries()) {
		const absPath = path.isAbsolute(file.filePath)
			? file.filePath
			: path.resolve(config.cwd, file.filePath);
		const jungleDir = path.dirname(absPath);

		if (jungleFiles.length > 1) {
			if (index > 0) lines.push("");
			const label = normalizePosixPath(path.relative(config.cwd, absPath));
			lines.push(`# --- ${label} ---`);
		}

		for (const rawLine of file.content.split(/\r?\n/)) {
			const entry = transformJungleLine(
				rawLine,
				combinedOriginal,
				config,
				jungleDir,
				generatedDir,
			);
			if (entry.projectPropKey !== undefined && entry.line !== undefined) {
				extraProjectProps.set(entry.projectPropKey, entry.line);
				continue;
			}
			if (entry.line !== undefined) lines.push(entry.line);
			if (entry.isBaseExclude) hasBaseExclude = true;
		}
	}

	return { lines, extraProjectProps, hasBaseExclude };
};

const normalizeOriginalJungles = (
	config: ResolvedConfig,
	original?: string | readonly OriginalJungleFile[],
): readonly OriginalJungleFile[] => {
	if (original === undefined) return [];
	if (typeof original === "string") {
		return [
			{
				filePath: path.join(config.cwd, "monkey.jungle"),
				content: original,
			},
		];
	}
	return original;
};

export const generateStoryJungle = (
	config: ResolvedConfig,
	generatedDir: string,
	originalJungles?: string | readonly OriginalJungleFile[],
): string => {
	const toRel = (p: string): string =>
		toRelativePosix(config.cwd, generatedDir, p);

	const files = normalizeOriginalJungles(config, originalJungles);

	if (files.length === 0) {
		const sourcePaths = [...config.sourcePaths.map(toRel), "."];
		const resourcePaths = config.resourcePaths.map(toRel);
		const lines = [
			"# AUTO-GENERATED BY monkey-story. DO NOT EDIT.",
			"project.manifest = manifest.xml",
			`project.typecheck = ${TYPECHECK_TO_JUNGLE[config.typecheckLevel]}`,
			"",
			`base.sourcePath = ${sourcePaths.join(";")}`,
			`base.resourcePath = ${resourcePaths.join(";")}`,
		];
		if (config.excludeAnnotations.length > 0) {
			lines.push(
				`base.excludeAnnotations = ${config.excludeAnnotations.join(";")}`,
			);
		}
		return `${lines.join("\n")}\n`;
	}

	const transformed = transformJungleFiles(files, config, generatedDir);

	const headerLines = [
		"# AUTO-GENERATED BY monkey-story. DO NOT EDIT.",
		"project.manifest = manifest.xml",
		`project.typecheck = ${TYPECHECK_TO_JUNGLE[config.typecheckLevel]}`,
		...transformed.extraProjectProps.values(),
		`base.sourcePath = ${toRel("source")};.`,
		`base.resourcePath = ${toRel("resources")}`,
		"",
	];

	const footerLines = [
		...(config.excludeAnnotations.length > 0
			? [
					"",
					"# Append monkey-story excludeAnnotations",
					transformed.hasBaseExclude
						? `base.excludeAnnotations = $(base.excludeAnnotations);${config.excludeAnnotations.join(";")}`
						: `base.excludeAnnotations = ${config.excludeAnnotations.join(";")}`,
				]
			: []),
	];

	return `${[...headerLines, ...transformed.lines, ...footerLines].join("\n")}\n`;
};
