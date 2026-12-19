export type HighlightTokenKind =
  'plain' | 'comment' | 'string' | 'annotation' | 'symbol' | 'keyword' | 'type' | 'number';

export interface HighlightToken {
  readonly kind: HighlightTokenKind;
  readonly text: string;
}

export interface HighlightedLine {
  readonly lineNumber: number;
  readonly tokens: readonly HighlightToken[];
}

const KEYWORDS = new Set([
  'as',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'do',
  'else',
  'enum',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'has',
  'hidden',
  'if',
  'import',
  'instanceof',
  'me',
  'module',
  'new',
  'null',
  'private',
  'protected',
  'public',
  'return',
  'self',
  'static',
  'switch',
  'throw',
  'true',
  'try',
  'typedef',
  'using',
  'var',
  'while',
]);

const isWordStart = (ch: string): boolean => /[A-Za-z_]/.test(ch);
const isWordChar = (ch: string): boolean => /[A-Za-z0-9_]/.test(ch);
const isDigit = (ch: string): boolean => /[0-9]/.test(ch);

const pushToken = (tokens: HighlightToken[], kind: HighlightTokenKind, text: string): void => {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind) {
    tokens[tokens.length - 1] = { kind, text: last.text + text };
  } else {
    tokens.push({ kind, text });
  }
};

export const highlightMonkeyC = (code: string): readonly HighlightedLine[] => {
  const rawLines = code.split(/\r?\n/);
  const result: HighlightedLine[] = [];
  let inBlockComment = false;

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const line = rawLines[lineIdx] ?? '';
    const tokens: HighlightToken[] = [];
    let i = 0;

    while (i < line.length) {
      if (inBlockComment) {
        const endIdx = line.indexOf('*/', i);
        if (endIdx === -1) {
          pushToken(tokens, 'comment', line.slice(i));
          i = line.length;
        } else {
          pushToken(tokens, 'comment', line.slice(i, endIdx + 2));
          i = endIdx + 2;
          inBlockComment = false;
        }
        continue;
      }

      const ch = line[i] ?? '';
      const next = line[i + 1] ?? '';

      // Line comment
      if (ch === '/' && next === '/') {
        pushToken(tokens, 'comment', line.slice(i));
        break;
      }

      // Block comment start
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        const endIdx = line.indexOf('*/', i + 2);
        if (endIdx === -1) {
          pushToken(tokens, 'comment', line.slice(i));
          i = line.length;
        } else {
          pushToken(tokens, 'comment', line.slice(i, endIdx + 2));
          i = endIdx + 2;
          inBlockComment = false;
        }
        continue;
      }

      // Annotation e.g. (:story)
      if (ch === '(' && next === ':') {
        const closeIdx = line.indexOf(')', i + 2);
        if (closeIdx !== -1 && /^\(:[A-Za-z0-9_,\s]+\)$/.test(line.slice(i, closeIdx + 1))) {
          pushToken(tokens, 'annotation', line.slice(i, closeIdx + 1));
          i = closeIdx + 1;
          continue;
        }
      }

      // String / char literal
      if (ch === '"' || ch === "'") {
        let j = i + 1;
        while (j < line.length) {
          const cur = line[j];
          if (cur === '\\') {
            j += 2;
            continue;
          }
          if (cur === ch) {
            j += 1;
            break;
          }
          j += 1;
        }
        pushToken(tokens, 'string', line.slice(i, j));
        i = j;
        continue;
      }

      // Monkey C Symbol e.g. :render, :label
      const prev = i > 0 ? (line[i - 1] ?? '') : '';
      if (ch === ':' && isWordStart(next) && !isWordChar(prev)) {
        let j = i + 2;
        while (j < line.length && isWordChar(line[j] ?? '')) {
          j += 1;
        }
        pushToken(tokens, 'symbol', line.slice(i, j));
        i = j;
        continue;
      }

      // Numbers (hex / float / int)
      if (isDigit(ch) && !isWordChar(prev)) {
        const rest = line.slice(i);
        const numMatch = /^(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)[lLfFdD]?/.exec(rest);
        if (numMatch) {
          pushToken(tokens, 'number', numMatch[0]);
          i += numMatch[0].length;
          continue;
        }
      }

      // Identifiers / keywords / types
      if (isWordStart(ch)) {
        let j = i + 1;
        while (j < line.length && isWordChar(line[j] ?? '')) {
          j += 1;
        }
        const word = line.slice(i, j);
        if (KEYWORDS.has(word)) {
          pushToken(tokens, 'keyword', word);
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          pushToken(tokens, 'type', word);
        } else {
          pushToken(tokens, 'plain', word);
        }
        i = j;
        continue;
      }

      pushToken(tokens, 'plain', ch);
      i += 1;
    }

    result.push({ lineNumber: lineIdx + 1, tokens });
  }

  return result;
};
