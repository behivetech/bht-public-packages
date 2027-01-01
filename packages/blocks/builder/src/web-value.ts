import {
  isUnsafeCss,
  UNSAFE_CSS_REASON,
  WEB_KEY,
} from "@behivetech/blocks.core/build";
import { failAt, type Where } from "./build-error.js";
import { cssProperty } from "./kebab.js";
import { cssText, isCssValue, isToken, tokenVar } from "./token-value.js";
import { UNITLESS_PROPERTIES } from "./constants.js";

/**
 * One declaration of the `web` hatch: a string is written as it is, a number gets `px` (zero stays `0`)
 * except for the unitless properties, a token becomes its `var()`, a `css` value inlines its tokens.
 *
 * @returns The CSS declaration without its semicolon, `name: value`.
 */
export const webDeclaration = (
  key: string,
  value: unknown,
  where: Where,
): string => {
  let text: string;

  if (!WEB_KEY.test(key)) {
    throw failAt(where, `"${key}" is not a property name`);
  }

  if (typeof value === "string") {
    if (isUnsafeCss(value)) {
      throw failAt(where, UNSAFE_CSS_REASON);
    }
    text = value;
  } else if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw failAt(where, `${String(value)} is not a finite number`);
    }
    text =
      (UNITLESS_PROPERTIES as readonly string[]).includes(key) || value === 0
        ? String(value)
        : `${value}px`;
  } else if (isCssValue(value)) {
    text = cssText(value, where);
  } else if (isToken(value)) {
    text = tokenVar(value, where);
  } else {
    throw failAt(
      where,
      "a web value is a string, a number, a token or a css value",
    );
  }

  return `${cssProperty(key)}: ${text}`;
};
