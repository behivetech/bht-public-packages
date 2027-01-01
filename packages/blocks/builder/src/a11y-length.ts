import { REM_DP } from "@behivetech/blocks.core/build";
import { nativeTokens } from "./native-tokens.js";
import { isToken } from "./token-value.js";

const LENGTH = /^(-?\d*\.?\d+)(px|rem)$/;

/**
 * A length of a definition in px (and dp: they are one on the page and on the phone) when it can be read: a number, a
 * `"<n>px"` or `"<n>rem"` text, or a length token. `undefined` for anything else (`%`, `auto`, `100%`).
 */
export const pxOf = (value: unknown): number | undefined => {
  let px: number | undefined;
  const match = typeof value === "string" ? LENGTH.exec(value.trim()) : null;

  if (typeof value === "number" && Number.isFinite(value)) {
    px = value;
  } else if (match) {
    px = Number(match[1]) * (match[2] === "rem" ? REM_DP : 1);
  } else if (isToken(value)) {
    const known = (nativeTokens.light as Readonly<Record<string, unknown>>)[
      value.name
    ];

    px = typeof known === "number" ? known : undefined;
  }

  return px;
};

/** Whether `object` has `key` of its own. */
export const has = (object: object, key: string): boolean =>
  Object.hasOwn(object, key);
