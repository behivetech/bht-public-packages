import { BlockError } from "./block-error.js";
import type { Token, TokenKind } from "./token-types.js";

import { CUSTOM_PROPERTY_NAME } from "./reserved-keys.js";

/**
 * A public styling hook: a custom property a consumer may set, with a token as its default. The
 * web builder writes `var(--name, <fallback>)`, so `hook("button-label-color", tokens.color.primary)`
 * is `var(--button-label-color, var(--md-sys-color-primary, #64558f))`; native resolves to the
 * fallback, because there is no cascade to set it.
 *
 * @param name The custom property name without the leading dashes.
 * @param fallback The token the hook resolves to when nobody sets it.
 * @returns A token the style properties of its kind accept.
 * @throws BlockError When the name is not a valid custom property name.
 */
export const hook = <K extends TokenKind>(
  name: string,
  fallback: Token<K>,
): Token<K> => {
  if (!CUSTOM_PROPERTY_NAME.test(name)) {
    throw new BlockError(
      `"${name}" is not a valid hook name (letters, digits and dashes, starting with a letter)`,
    );
  }

  return { name, fallback } as unknown as Token<K>;
};
