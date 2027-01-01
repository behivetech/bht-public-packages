import { isUnsafeCss, UNSAFE_CSS_REASON } from "./unsafe-css.js";
import { isUnsafeSelector, UNSAFE_SELECTOR_REASON } from "./unsafe-selector.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The text of a `css` value (`css` tag): its raw strings and its string and number parts, a token as a `var()`. */
const cssValueText = (value: Record<string, unknown>): string | undefined => {
  const { strings, values } = value;
  let text: string | undefined;

  if (Array.isArray(strings) && Array.isArray(values)) {
    text = strings.reduce(
      (joined: string, string: unknown, index: number) =>
        `${joined}${String(string)}${index < values.length ? partText(values[index]) : ""}`,
      "",
    );
  }

  return text;
};

const partText = (part: unknown): string =>
  isRecord(part) && typeof part.name === "string"
    ? `var(--${part.name})`
    : String(part);

/** Why `key` or `value` of `web` cannot be written, or `undefined`. */
const explain = (key: string, value: unknown): string | undefined => {
  const text = isRecord(value) ? cssValueText(value) : undefined;
  let reason: string | undefined;

  if (key.startsWith("&") && isUnsafeSelector(key)) {
    reason = UNSAFE_SELECTOR_REASON;
  } else if (!key.startsWith("&") && isUnsafeCss(key)) {
    reason = UNSAFE_CSS_REASON;
  } else if (typeof value === "string" && isUnsafeCss(value)) {
    reason = UNSAFE_CSS_REASON;
  } else if (text !== undefined && isUnsafeCss(text, { multiline: true })) {
    reason = UNSAFE_CSS_REASON;
  }

  return reason;
};

/**
 * The path and reason of the first key or text value inside `web` (at any depth: `&` blocks, `@container`,
 * `@media`, `@page`, `@keyframes`) that cannot be written into CSS, as `path: reason`, or `undefined`.
 */
export const findUnsafeWeb = (
  web: Record<string, unknown>,
  at: string,
): string | undefined => {
  let found: string | undefined;

  for (const [key, value] of Object.entries(web)) {
    const path = `${at}.${key}`;
    const reason = found === undefined ? explain(key, value) : undefined;

    if (reason !== undefined) {
      found = `${path}: ${reason}`;
    } else if (found === undefined && isRecord(value)) {
      found =
        cssValueText(value) === undefined
          ? findUnsafeWeb(value, path)
          : undefined;
    }
  }

  return found;
};
