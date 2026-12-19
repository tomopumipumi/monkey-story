export type TokenKind =
	"string" | "char" | "number" | "arrow" | "ident" | "punct" | "other";

export interface Token {
	readonly kind: TokenKind;
	readonly value: string;
}

export interface TokenRange {
	readonly start: number;
	readonly end: number;
}

export interface TokenStream {
	readonly tokens: readonly Token[];
	readonly brackets: ReadonlyMap<number, number>;
}

export interface FunctionNode {
	readonly name: string;
	readonly annotations: readonly string[];
	readonly body: TokenRange;
}

export interface ModuleNode {
	readonly moduleName: string;
	readonly annotations: readonly string[];
	readonly functions: readonly FunctionNode[];
}

export interface ParsedMonkeyC {
	readonly stream: TokenStream;
	readonly modules: readonly ModuleNode[];
}
