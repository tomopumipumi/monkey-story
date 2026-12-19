import type { Token } from "./types";

const TOKEN_PATTERN =
	/(?<comment>\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\.|[^"\\])*")|(?<char>'(?:\\.|[^'\\])*')|(?<arrow>=>)|(?<number>0[xX][0-9a-fA-F]+[lL]?|\d+(?:\.\d+)?[fFdDlL]?)|(?<ident>[A-Za-z_][A-Za-z0-9_]*)|(?<punct>[{}()[\],;:?])|(?<other>\S)/g;

const ESCAPE_MAP: Readonly<Record<string, string>> = {
	'"': '"',
	"\\": "\\",
	n: "\n",
	r: "\r",
	t: "\t",
};

const toToken = (
	groups: Record<string, string | undefined>,
): Token | undefined => {
	if (groups.comment !== undefined) return undefined;
	if (groups.string !== undefined)
		return { kind: "string", value: groups.string };
	if (groups.char !== undefined) return { kind: "char", value: groups.char };
	if (groups.arrow !== undefined) return { kind: "arrow", value: groups.arrow };
	if (groups.number !== undefined)
		return { kind: "number", value: groups.number };
	if (groups.ident !== undefined) return { kind: "ident", value: groups.ident };
	if (groups.punct !== undefined) return { kind: "punct", value: groups.punct };
	if (groups.other !== undefined) return { kind: "other", value: groups.other };
	return undefined;
};

export const tokenize = (code: string): readonly Token[] =>
	[...code.matchAll(TOKEN_PATTERN)].flatMap((match) => {
		const token = match.groups ? toToken(match.groups) : undefined;
		return token ? [token] : [];
	});

export const unescapeString = (raw: string): string =>
	raw
		.slice(1, -1)
		.replace(/\\(["\\nrt])/g, (_, ch: string) => ESCAPE_MAP[ch] ?? ch);
