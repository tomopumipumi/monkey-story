import fs from "node:fs";
import path from "node:path";
import type {
	CapturedStoryItem,
	FolderSourceEntry,
	StorySourceIndex,
	StorySourceLocation,
} from "./types";

const MAX_ENCLOSING_LOOKBACK_LINES = 40;

const toPosixPath = (p: string): string => p.replace(/\\/g, "/");

const escapeRegExp = (value: string): string =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripCommentsAndStringsForBraces = (line: string): string =>
	line
		.replace(/\/\/.*$/, "")
		.replace(/"(?:\\.|[^"\\])*"/g, '""')
		.replace(/'(?:\\.|[^'\\])*'/g, "''");

const countDelta = (line: string, open: string, close: string): number => {
	const clean = stripCommentsAndStringsForBraces(line);
	let delta = 0;
	for (const ch of clean) {
		if (ch === open) delta += 1;
		else if (ch === close) delta -= 1;
	}
	return delta;
};

const expandBalancedRange = (
	lines: readonly string[],
	startIdx: number,
	open: "{" | "(",
	close: "}" | ")",
): { startLine: number; endLine: number } => {
	let depth = 0;
	let opened = false;

	for (let i = startIdx; i < lines.length; i++) {
		const clean = stripCommentsAndStringsForBraces(lines[i] ?? "");
		for (const ch of clean) {
			if (ch === open) {
				depth += 1;
				opened = true;
			} else if (ch === close) {
				depth -= 1;
				if (opened && depth <= 0) {
					return { startLine: startIdx + 1, endLine: i + 1 };
				}
			}
		}
	}

	return { startLine: startIdx + 1, endLine: startIdx + 1 };
};

const findEnclosingBlockStart = (
	lines: readonly string[],
	hitIdx: number,
): { index: number; open: "{" | "("; close: "}" | ")" } | undefined => {
	const minIdx = Math.max(0, hitIdx - MAX_ENCLOSING_LOOKBACK_LINES);
	let braceDebt = 0;
	let parenDebt = 0;

	for (let i = hitIdx; i >= minIdx; i--) {
		const line = lines[i] ?? "";
		const clean = stripCommentsAndStringsForBraces(line);

		if (i === hitIdx) {
			if (clean.includes("{")) {
				return { index: i, open: "{", close: "}" };
			}
			if (clean.includes("(") && countDelta(line, "(", ")") > 0) {
				return { index: i, open: "(", close: ")" };
			}
		}

		braceDebt += countDelta(line, "{", "}");
		if (braceDebt > 0) {
			return { index: i, open: "{", close: "}" };
		}

		parenDebt += countDelta(line, "(", ")");
		if (parenDebt > 0) {
			return { index: i, open: "(", close: ")" };
		}
	}

	return undefined;
};

const findStoryNameLineIndex = (
	lines: readonly string[],
	label: string,
): number => {
	const escaped = escapeRegExp(label);

	const sameLineRe = new RegExp(`:name\\s*=>\\s*["']${escaped}["']`);
	const sameLineHit = lines.findIndex((line) => sameLineRe.test(line));
	if (sameLineHit !== -1) return sameLineHit;

	const literalRe = new RegExp(`["']${escaped}["']`);
	const wrappedHit = lines.findIndex((line, idx) => {
		if (!literalRe.test(line) || idx === 0) return false;
		const prev = (lines[idx - 1] ?? "").trim();
		return /:name\s*=>$/.test(prev);
	});
	if (wrappedHit !== -1) return wrappedHit;

	return lines.findIndex((line) => literalRe.test(line));
};

export const locateStoryLineRange = (
	content: string,
	label: string,
): { startLine: number; endLine: number } | undefined => {
	const lines = content.split(/\r?\n/);
	const hitIdx = findStoryNameLineIndex(lines, label);
	if (hitIdx === -1) return undefined;

	const enclosing = findEnclosingBlockStart(lines, hitIdx);
	if (enclosing) {
		const range = expandBalancedRange(
			lines,
			enclosing.index,
			enclosing.open,
			enclosing.close,
		);
		if (range.endLine >= hitIdx + 1) {
			return range;
		}
	}

	return { startLine: hitIdx + 1, endLine: hitIdx + 1 };
};

export const buildStorySourceIndex = (
	cwd: string,
	entries: readonly FolderSourceEntry[],
): StorySourceIndex => {
	const sources: Record<string, string> = {};
	const filesByFolder: Record<string, string[]> = {};

	for (const entry of entries) {
		const absPath = path.isAbsolute(entry.filePath)
			? entry.filePath
			: path.resolve(cwd, entry.filePath);
		const relPath = toPosixPath(path.relative(cwd, absPath));

		if (!(relPath in sources)) {
			if (!fs.existsSync(absPath)) continue;
			sources[relPath] = fs.readFileSync(absPath, "utf-8");
		}

		const list = filesByFolder[entry.folderPath] ?? [];
		if (!list.includes(relPath)) {
			list.push(relPath);
			filesByFolder[entry.folderPath] = list;
		}
	}

	return { sources, filesByFolder };
};

export const attachStorySources = (
	stories: readonly CapturedStoryItem[],
	index: StorySourceIndex | undefined,
): {
	readonly stories: readonly CapturedStoryItem[];
	readonly sources?: Readonly<Record<string, string>>;
} => {
	if (!index) return { stories };

	const referencedFiles = new Set<string>();

	const enriched = stories.map((item) => {
		const candidates = index.filesByFolder[item.folderPath] ?? [];
		if (candidates.length === 0) return item;

		let resolved: StorySourceLocation | undefined;

		for (const filePath of candidates) {
			const code = index.sources[filePath];
			if (code === undefined) continue;
			const range = locateStoryLineRange(code, item.label);
			if (range) {
				resolved = { filePath, ...range };
				break;
			}
		}

		const onlyFile = candidates[0];
		if (!resolved && candidates.length === 1 && onlyFile !== undefined) {
			resolved = { filePath: onlyFile };
		}

		if (!resolved) return item;
		referencedFiles.add(resolved.filePath);
		return { ...item, source: resolved };
	});

	if (referencedFiles.size === 0) {
		return { stories: enriched };
	}

	const sources: Record<string, string> = {};
	for (const filePath of referencedFiles) {
		const code = index.sources[filePath];
		if (code !== undefined) {
			sources[filePath] = code;
		}
	}

	return { stories: enriched, sources };
};
