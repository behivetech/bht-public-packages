import { type CssValue } from "@behivetech/blocks.core";
import {
  CSS_IDENTIFIER,
  isUnsafeCss,
  UNSAFE_CSS_REASON,
} from "@behivetech/blocks.core/build";
import { failAt, type Where } from "./build-error.js";
import { webTokens } from "./web-tokens.js";

/** A token as it exists at run time: its name, and for a hook the token it falls back to. */
export interface TokenLike {
  readonly name: string;
  readonly fallback?: TokenLike;
}

/** Whether `value` is a token or a hook (an object with a string `name`). */
export const isToken = (value: unknown): value is TokenLike =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { name?: unknown }).name === "string";

/** Whether `value` is the result of the `css` tag. */
export const isCssValue = (value: unknown): value is CssValue =>
  typeof value === "object" &&
  value !== null &&
  Array.isArray((value as { strings?: unknown }).strings) &&
  Array.isArray((value as { values?: unknown }).values);

/** The light value of a token, the fallback its `var()` carries. */
const lightValue = (token: TokenLike, where: Where): string => {
  const known = Object.hasOwn(webTokens, token.name);
  const value = known
    ? (webTokens as Readonly<Record<string, string>>)[token.name]
    : undefined;

  if (value === undefined) {
    throw failAt(
      where,
      `"${token.name}" is not a design token (use tokens.* or hook())`,
    );
  }

  return value;
};

/**
 * A token as CSS (contract 6.2): `var(--name, <light value>)`. A hook's fallback is the `var()` of the
 * token it falls back to, so `hook("button-label-color", tokens.color.primary)` is
 * `var(--button-label-color, var(--md-sys-color-primary, #64558f))`.
 */
export const tokenVar = (token: TokenLike, where: Where): string => {
  if (!CSS_IDENTIFIER.test(token.name)) {
    throw failAt(where, `"${token.name}" is not a valid custom property name`);
  }
  const fallback = token.fallback
    ? tokenVar(token.fallback, where)
    : lightValue(token, where);

  return `var(--${token.name}, ${fallback})`;
};

/** One interpolated part of a `css` value: a token as its `var()`, text or a number as it is. */
const cssPart = (part: unknown, where: Where): string => {
  let text: string;

  if (isToken(part)) {
    text = tokenVar(part, where);
  } else if (typeof part === "string") {
    text = part;
  } else if (typeof part === "number" && Number.isFinite(part)) {
    text = String(part);
  } else {
    throw failAt(
      where,
      `${JSON.stringify(part)} cannot go in a css value (a token, a finite number or text)`,
    );
  }

  return text;
};

/**
 * A `css` value written out: its raw text, with each part where it was interpolated. The whole text is checked
 * once (`isUnsafeCss`, line breaks and tabs allowed), so a part cannot close what the text around it opened.
 */
export const cssText = (value: CssValue, where: Where): string => {
  const text = value.strings.reduce(
    (joined, string, index) =>
      `${joined}${string}${index < value.values.length ? cssPart(value.values[index], where) : ""}`,
    "",
  );

  if (isUnsafeCss(text, { multiline: true })) {
    throw failAt(where, UNSAFE_CSS_REASON);
  }

  return text;
};
