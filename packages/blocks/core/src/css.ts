import type { Token } from "./token-types.js";

declare const cssValueBrand: unique symbol;

/** What `css` may interpolate: a token (written as its `var()`), or text or a number (written as they are). */
export type CssPart = Token | string | number;

/**
 * A composite web value: the raw text between the interpolated parts, and the parts, kept apart so the
 * builder can inline each. Only `css` makes one.
 */
export interface CssValue {
  readonly [cssValueBrand]: true;
  /** The raw text between the parts: one more entry than `values`. */
  readonly strings: readonly string[];
  readonly values: readonly CssPart[];
}

/**
 * Tagged template for a composite web value, written in the `web` hatch:
 * `css\`opacity ${tokens.motion.durationShort2} ${tokens.motion.easingStandard}\``. The builder
 * writes each token as its `var(--name, <fallback>)`, and a string or a number as it is.
 *
 * The text is kept raw and checked as one text (`isUnsafeCss`, line breaks allowed): a `\`, a `;`, `{` or `}` (quoted or not), a comment mark, an unquoted `url(` or a quote or bracket left open is refused at build.
 *
 * @param strings The literal text around the parts.
 * @param values The parts, in order: tokens, strings or numbers.
 * @returns The value, with no text joined yet.
 */
export const css = (
  strings: TemplateStringsArray,
  ...values: readonly CssPart[]
): CssValue => ({ strings: [...strings.raw], values }) as unknown as CssValue;
