import path from "node:path";
import type { AutoTitleConfig } from "../../config";
import type { ScannedStoryFile } from "./types";

const STORY_SUFFIX_RE = /\.stories\.mc$/i;

export const cleanPathSegments = (raw: string): string[] =>
	raw
		.replace(/\\/g, "/")
		.split("/")
		.map((s) => s.trim())
		.filter(Boolean);

const formatSegment = (
	segment: string,
	mode: "as-is" | "capitalize",
): string =>
	mode === "capitalize" && segment.length > 0
		? segment.charAt(0).toUpperCase() + segment.slice(1)
		: segment;

const stripBaseDirectory = (
	relativePath: string,
	baseDirectory: string,
): string => {
	const normalizedBase = baseDirectory.replace(/\\/g, "/").replace(/\/+$/, "");
	return normalizedBase &&
		normalizedBase !== "." &&
		relativePath.startsWith(`${normalizedBase}/`)
		? relativePath.slice(normalizedBase.length + 1)
		: relativePath;
};

const dedupeTrailingSegment = (
	segments: readonly string[],
	enabled: boolean,
): readonly string[] => {
	if (!enabled || segments.length < 2) return segments;

	const last = segments.at(-1);
	const parent = segments.at(-2);
	if (
		last &&
		parent &&
		(last.toLowerCase() === parent.toLowerCase() ||
			last.toLowerCase() === "index")
	) {
		return segments.slice(0, -1);
	}
	return segments;
};

export const resolveStoryTitle = (
	file: ScannedStoryFile,
	options: Required<AutoTitleConfig>,
): string => {
	const prefixSegments = file.titlePrefix
		? cleanPathSegments(file.titlePrefix)
		: [];

	if (file.explicitTitle && file.explicitTitle.trim().length > 0) {
		return [...prefixSegments, ...cleanPathSegments(file.explicitTitle)].join(
			"/",
		);
	}

	const relFromBase = stripBaseDirectory(file.relativePath, file.baseDirectory);
	const rawSegments = cleanPathSegments(
		relFromBase.replace(STORY_SUFFIX_RE, ""),
	);
	const deduped = dedupeTrailingSegment(
		rawSegments,
		options.dedupeDirectoryName,
	);

	const fallbackName = path.posix
		.basename(file.relativePath)
		.replace(STORY_SUFFIX_RE, "");

	const resolvedSegments = deduped.length > 0 ? deduped : [fallbackName];
	const formatted = resolvedSegments.map((s) =>
		formatSegment(s, options.segmentFormat),
	);

	return [...prefixSegments, ...formatted].join("/");
};
