import type { Token, TokenRange, TokenStream } from "./types";

const OPEN_TO_CLOSE: Readonly<Record<string, string>> = {
	"{": "}",
	"(": ")",
	"[": "]",
};

export const createTokenStream = (tokens: readonly Token[]): TokenStream => {
	const { pairs } = tokens.reduce<{
		readonly stack: readonly {
			readonly index: number;
			readonly expected: string;
		}[];
		readonly pairs: readonly (readonly [number, number])[];
	}>(
		(acc, token, index) => {
			if (token.kind !== "punct") return acc;

			const expected = OPEN_TO_CLOSE[token.value];
			if (expected) {
				return {
					stack: [...acc.stack, { index, expected }],
					pairs: acc.pairs,
				};
			}

			const top = acc.stack.at(-1);
			if (top && top.expected === token.value) {
				return {
					stack: acc.stack.slice(0, -1),
					pairs: [...acc.pairs, [top.index, index] as const],
				};
			}
			return acc;
		},
		{ stack: [], pairs: [] },
	);

	return { tokens, brackets: new Map(pairs) };
};

export const skipBracket = (
	stream: TokenStream,
	index: number,
): number | undefined => {
	const token = stream.tokens[index];
	if (token?.kind !== "punct" || !OPEN_TO_CLOSE[token.value]) {
		return undefined;
	}
	const close = stream.brackets.get(index);
	return close !== undefined ? close + 1 : undefined;
};

export const findAtDepth = (
	stream: TokenStream,
	range: TokenRange,
	decide: (index: number) => "match" | "stop" | "continue",
): number | undefined => {
	const walk = (index: number): number | undefined => {
		if (index >= range.end) return undefined;
		const result = decide(index);
		if (result === "match") return index;
		if (result === "stop") return undefined;
		return walk(skipBracket(stream, index) ?? index + 1);
	};
	return walk(range.start);
};

export const splitByComma = (
	stream: TokenStream,
	range: TokenRange,
): readonly TokenRange[] => {
	const walk = (
		index: number,
		segStart: number,
		acc: readonly TokenRange[],
	): readonly TokenRange[] => {
		if (index >= range.end) {
			return segStart < range.end
				? [...acc, { start: segStart, end: range.end }]
				: acc;
		}
		const token = stream.tokens[index];
		if (token?.kind === "punct" && token.value === ",") {
			const nextAcc =
				segStart < index ? [...acc, { start: segStart, end: index }] : acc;
			return walk(index + 1, index + 1, nextAcc);
		}
		return walk(skipBracket(stream, index) ?? index + 1, segStart, acc);
	};
	return walk(range.start, range.start, []);
};
