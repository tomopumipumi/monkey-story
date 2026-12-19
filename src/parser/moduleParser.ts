import { createTokenStream, findAtDepth, skipBracket } from "./cursor";
import { collectAnnotations } from "./literals";
import { tokenize } from "./tokenizer";
import type {
	FunctionNode,
	ModuleNode,
	ParsedMonkeyC,
	TokenRange,
	TokenStream,
} from "./types";

const MODIFIERS: ReadonlySet<string> = new Set([
	"public",
	"private",
	"protected",
	"hidden",
	"static",
]);

const skipModifiers = (stream: TokenStream, index: number): number => {
	const token = stream.tokens[index];
	return token?.kind === "ident" && MODIFIERS.has(token.value)
		? skipModifiers(stream, index + 1)
		: index;
};

const findBlockOpen = (
	stream: TokenStream,
	range: TokenRange,
): number | undefined =>
	findAtDepth(stream, range, (i) => {
		const token = stream.tokens[i];
		if (token?.kind === "punct" && token.value === "{") return "match";
		if (token?.kind === "punct" && token.value === ";") return "stop";
		return "continue";
	});

interface ScopeResult {
	readonly functions: readonly FunctionNode[];
	readonly modules: readonly ModuleNode[];
}

const parseScope = (
	stream: TokenStream,
	range: TokenRange,
	parentNames: readonly string[],
): ScopeResult => {
	const walk = (index: number, acc: ScopeResult): ScopeResult => {
		if (index >= range.end) return acc;

		const { annotations, nextIndex: afterAnn } = collectAnnotations(
			stream,
			index,
		);
		const declIndex = skipModifiers(stream, afterAnn);
		const token = stream.tokens[declIndex];
		if (!token) return acc;

		if (token.kind === "ident" && token.value === "module") {
			const nameTok = stream.tokens[declIndex + 1];
			const braceTok = stream.tokens[declIndex + 2];
			const close =
				braceTok?.kind === "punct" && braceTok.value === "{"
					? stream.brackets.get(declIndex + 2)
					: undefined;

			if (nameTok?.kind === "ident" && close !== undefined) {
				const qualified = [...parentNames, nameTok.value];
				const body = parseScope(
					stream,
					{ start: declIndex + 3, end: close },
					qualified,
				);
				const node: ModuleNode = {
					moduleName: qualified.join("."),
					annotations,
					functions: body.functions,
				};
				return walk(close + 1, {
					...acc,
					modules: [...acc.modules, node, ...body.modules],
				});
			}
		}

		if (token.kind === "ident" && token.value === "class") {
			const open = findBlockOpen(stream, {
				start: declIndex + 1,
				end: range.end,
			});
			const close = open !== undefined ? stream.brackets.get(open) : undefined;
			return walk(close !== undefined ? close + 1 : declIndex + 1, acc);
		}

		if (
			parentNames.length > 0 &&
			token.kind === "ident" &&
			token.value === "function"
		) {
			const nameTok = stream.tokens[declIndex + 1];
			const open = findBlockOpen(stream, {
				start: declIndex + 2,
				end: range.end,
			});
			const close = open !== undefined ? stream.brackets.get(open) : undefined;

			if (
				nameTok?.kind === "ident" &&
				open !== undefined &&
				close !== undefined
			) {
				const fn: FunctionNode = {
					name: nameTok.value,
					annotations,
					body: { start: open + 1, end: close },
				};
				return walk(close + 1, {
					...acc,
					functions: [...acc.functions, fn],
				});
			}
		}

		return walk(skipBracket(stream, declIndex) ?? declIndex + 1, acc);
	};

	return walk(range.start, { functions: [], modules: [] });
};

export const parseMonkeyC = (code: string): ParsedMonkeyC => {
	const stream = createTokenStream(tokenize(code));
	const { modules } = parseScope(
		stream,
		{ start: 0, end: stream.tokens.length },
		[],
	);
	return { stream, modules };
};
