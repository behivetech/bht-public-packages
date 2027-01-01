declare const tokenKind: unique symbol;

/** What a token holds; a style property accepts only the kinds that make sense for it. */
export type TokenKind =
  | "color"
  | "length"
  | "number"
  | "font"
  | "weight"
  | "tracking"
  | "duration"
  | "easing"
  | "shadow";

/**
 * A reference to a design token: a value (an object with the token's CSS name), not a string, so the
 * web builder writes `var(--name, <light value>)` and the native builder looks the value up per
 * scheme. The kind is a type only; the object holds just the name. Only the generated `tokens` and a
 * hook make one.
 */
export interface Token<K extends TokenKind = TokenKind> {
  readonly [tokenKind]: K;
  /** The custom property name without the leading dashes, e.g. `md-sys-color-primary`. */
  readonly name: string;
  /** For a hook: the fallback the hook resolves to when nobody sets it. */
  readonly fallback?: Token<K>;
}

/**
 * Makes the reference for one custom property. The generated `tokens` module is its only caller.
 *
 * @param name - The custom property name without the leading dashes.
 * @returns The token, typed with the kind the generator gave it.
 */
export const createToken = <K extends TokenKind>(name: string): Token<K> =>
  ({ name }) as unknown as Token<K>;
