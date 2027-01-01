import { webTokens } from "../web-tokens.js";
import { TOKEN_PATHS, type Expr } from "./expr.js";
import { unsafeInTemplate } from "./literal.js";

/** A web value: text as it is, or text with design tokens in it, written with the `css` tag. */
export type WebExpr =
  { readonly text: string } | { readonly parts: ReadonlyArray<string | Expr> };

const PAIRS: Readonly<Record<string, number>> = {
  "(": 1,
  ")": -1,
  "[": 1,
  "]": -1,
};

/** Splits `text` at `separator` where it is outside parentheses, brackets and quotes. */
export const splitTop = (text: string, separator: RegExp): string[] => {
  const found: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;

  [...text].forEach((char, index) => {
    if (quote) {
      quote = char === quote ? "" : quote;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else {
      depth += PAIRS[char] ?? 0;
      if (depth === 0 && separator.test(char)) {
        found.push(text.slice(start, index));
        start = index + 1;
      }
    }
  });
  found.push(text.slice(start));

  return found.map((part) => part.trim()).filter((part) => part !== "");
};

/** `var(--x, fallback)` taken apart; `undefined` when the text is anything else. */
const readVar = (
  text: string,
): { name: string; fallback?: string } | undefined => {
  const match = /^var\(\s*--([A-Za-z0-9_-]+)\s*(?:,([\s\S]*))?\)$/.exec(text);
  let read: { name: string; fallback?: string } | undefined;

  if (match?.[1]) {
    read = { name: match[1], fallback: match[2]?.trim() };
  }

  return read;
};

const squash = (text: string): string =>
  text.replace(/\s+/g, " ").trim().toLowerCase();

/** What a token's own light value says of a literal fallback written beside it: nothing when they agree. */
const drift = (
  name: string,
  fallback: string | undefined,
): string | undefined => {
  const light = (webTokens as Readonly<Record<string, string>>)[name];
  let note: string | undefined;

  if (
    light !== undefined &&
    fallback !== undefined &&
    !fallback.startsWith("var(") &&
    squash(fallback) !== squash(light)
  ) {
    note = `the fallback ${fallback} of --${name} becomes the token's own ${light}`;
  }

  return note;
};

/**
 * A `var()` as a token or a hook: `var(--md-sys-color-primary, var(--color-primary))` is the token (the
 * hand-written alias fallback gives way to the token's light value), `var(--button-label-color, <a token>)` is a
 * hook. Anything else is `undefined` and stays text.
 */
export const readTokenVar = (
  text: string,
  onDrift?: (note: string) => void,
): Expr | undefined => {
  const read = readVar(text);
  const path = read ? TOKEN_PATHS.get(read.name) : undefined;
  let expr: Expr | undefined;

  if (read && path) {
    const note = drift(read.name, read.fallback);

    if (note) {
      onDrift?.(note);
    }
    expr = { k: "token", path };
  } else if (read?.fallback !== undefined) {
    const inner = readTokenVar(read.fallback, onDrift);

    if (inner?.k === "token") {
      expr = { k: "hook", name: read.name, fallback: inner.path };
    }
  }

  return expr;
};

const NUMBER = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|%)?$/;

/** One space-separated piece of a value: a number, a length, a token or a keyword. */
export const readAtom = (
  text: string,
  onDrift?: (note: string) => void,
): Expr => {
  const number = NUMBER.exec(text);
  let expr: Expr = { k: "lit", v: text };

  if (text.startsWith("var(")) {
    expr = readTokenVar(text, onDrift) ?? expr;
  } else if (number?.[1] !== undefined && (!number[2] || number[2] === "px")) {
    expr = { k: "lit", v: Number(number[1]) };
  }

  return expr;
};

/** The index just after the parenthesis that closes the one opened at `open`. */
const closeOf = (text: string, open: number): number => {
  let depth = 0;
  let index = open;

  do {
    depth += PAIRS[text[index] ?? ""] ?? 0;
    index += 1;
  } while (depth > 0 && index < text.length);

  return index;
};

/**
 * The text of a web declaration with each `var()` of a design token replaced by the token: it is written with the
 * `css` tag, so the builder gives it the token's own fallback. A value with no token stays plain text.
 */
export const readWeb = (
  raw: string,
  onDrift?: (note: string) => void,
): WebExpr => {
  const parts: Array<string | Expr> = [];
  let found = false;
  let from = 0;
  let at = raw.indexOf("var(");

  while (at !== -1) {
    const end = closeOf(raw, at + 3);
    const expr = readTokenVar(raw.slice(at, end), onDrift);

    if (expr) {
      parts.push(raw.slice(from, at), expr);
      from = end;
      found = true;
    }
    at = raw.indexOf("var(", expr ? end : at + 4);
  }
  parts.push(raw.slice(from));

  return found && !unsafeInTemplate(raw) ? { parts } : { text: raw };
};
