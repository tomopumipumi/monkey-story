import { findAtDepth, splitByComma } from "./cursor";
import { unescapeString } from "./tokenizer";
import type { TokenRange, TokenStream } from "./types";

const parseAnnotationGroup = (
	stream: TokenStream,
	openParen: number,
):
	| { readonly annotations: readonly string[]; readonly nextIndex: number }
	| undefined => {
	const open = stream.tokens[openParen];
	const closeParen =
		open?.kind === "punct" && open.value === "("
			? stream.brackets.get(openParen)
			: undefined;
	if (closeParen === undefined || closeParen <= openParen + 1) return undefined;

	const segments = splitByComma(stream, {
		start: openParen + 1,
		end: closeParen,
	});
	if (segments.length === 0) return undefined;

	const names = segments.map(({ start, end }) => {
		const colon = stream.tokens[start];
		const ident = stream.tokens[start + 1];
		return end - start === 2 &&
			colon?.kind === "punct" &&
			colon.value === ":" &&
			ident?.kind === "ident"
			? ident.value
			: undefined;
	});

	return names.every((n): n is string => n !== undefined)
		? { annotations: names, nextIndex: closeParen + 1 }
		: undefined;
};

export const collectAnnotations = (
	stream: TokenStream,
	start: number,
): { readonly annotations: readonly string[]; readonly nextIndex: number } => {
	const step = (
		index: number,
		acc: readonly string[],
	): {
		readonly annotations: readonly string[];
		readonly nextIndex: number;
	} => {
		const group = parseAnnotationGroup(stream, index);
		return group
			? step(group.nextIndex, [...acc, ...group.annotations])
			: { annotations: acc, nextIndex: index };
	};
	return step(start, []);
};

export const findReturnBlock = (
	stream: TokenStream,
	body: TokenRange,
	opener: "{" | "[",
): number | undefined => {
	const returnIdx = findAtDepth(stream, body, (i) => {
		const cur = stream.tokens[i];
		const next = stream.tokens[i + 1];
		return cur?.kind === "ident" &&
			cur.value === "return" &&
			next?.kind === "punct" &&
			next.value === opener
			? "match"
			: "continue";
	});
	return returnIdx !== undefined ? returnIdx + 1 : undefined;
};

export const parseDictionaryStrings = (
	stream: TokenStream,
	openBrace: number,
): ReadonlyMap<string, string> => {
	const closeBrace = stream.brackets.get(openBrace);
	if (closeBrace === undefined) return new Map();

	const entries = splitByComma(stream, {
		start: openBrace + 1,
		end: closeBrace,
	}).flatMap(({ start, end }): readonly (readonly [string, string])[] => {
		if (end - start !== 4) return [];
		const [t0, t1, t2, t3] = stream.tokens.slice(start, end);
		return t0?.kind === "punct" &&
			t0.value === ":" &&
			t1?.kind === "ident" &&
			t2?.kind === "arrow" &&
			t3?.kind === "string"
			? [[t1.value, unescapeString(t3.value)] as const]
			: [];
	});

	return new Map(entries);
};

export const extractStringFieldFromArray = (
	stream: TokenStream,
	openBracket: number,
	key: string,
): readonly string[] => {
	const closeBracket = stream.brackets.get(openBracket);
	if (closeBracket === undefined) return [];

	return splitByComma(stream, {
		start: openBracket + 1,
		end: closeBracket,
	}).flatMap(({ start }) => {
		const first = stream.tokens[start];
		if (first?.kind !== "punct" || first.value !== "{") return [];
		const value = parseDictionaryStrings(stream, start).get(key);
		return value !== undefined ? [value] : [];
	});
};

export interface DictionaryLiteralSummary {
	readonly keys: readonly string[];
	readonly stringFields: ReadonlyMap<string, string>;
}

export const parseDictionaryKeys = (
	stream: TokenStream,
	openBrace: number,
): readonly string[] => {
	const closeBrace = stream.brackets.get(openBrace);
	if (closeBrace === undefined) return [];

	return splitByComma(stream, {
		start: openBrace + 1,
		end: closeBrace,
	}).flatMap(({ start, end }) => {
		if (end - start < 4) return [];
		const [t0, t1, t2] = stream.tokens.slice(start, start + 3);
		return t0?.kind === "punct" &&
			t0.value === ":" &&
			t1?.kind === "ident" &&
			t2?.kind === "arrow"
			? [t1.value]
			: [];
	});
};

export const extractDictionariesFromArray = (
	stream: TokenStream,
	openBracket: number,
): readonly DictionaryLiteralSummary[] => {
	const closeBracket = stream.brackets.get(openBracket);
	if (closeBracket === undefined) return [];

	return splitByComma(stream, {
		start: openBracket + 1,
		end: closeBracket,
	}).flatMap(({ start }) => {
		const first = stream.tokens[start];
		if (first?.kind !== "punct" || first.value !== "{") return [];
		return [
			{
				keys: parseDictionaryKeys(stream, start),
				stringFields: parseDictionaryStrings(stream, start),
			},
		];
	});
};
