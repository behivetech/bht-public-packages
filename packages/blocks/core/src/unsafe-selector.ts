import { isUnsafeCss } from "./unsafe-css.js";

/** Whether every top-level, comma-separated selector of `key` holds an `&` outside quotes and brackets (an `&` inside `:not(&)` anchors nothing). */
const everySelectorHasAmpersand = (key: string): boolean => {
  const found: boolean[] = [false];
  let depth = 0;
  let quote = "";

  for (const character of key) {
    if (quote !== "") {
      quote = character === quote ? "" : quote;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if ("([".includes(character)) {
      depth += 1;
    } else if (")]".includes(character)) {
      depth -= 1;
    } else if (character === "," && depth === 0) {
      found.push(false);
    } else if (character === "&" && depth === 0) {
      found[found.length - 1] = true;
    }
  }

  return found.every(Boolean);
};

/**
 * Whether an `&` selector key of `web` cannot be written: it is unsafe text (`isUnsafeCss`), or one of its
 * comma-separated selectors has no `&`, so it would style something beyond the block (`"&, body"`).
 */
export const isUnsafeSelector = (key: string): boolean =>
  isUnsafeCss(key) || !everySelectorHasAmpersand(key);

/** What a refused selector key has wrong beyond `UNSAFE_CSS_REASON`. */
export const UNSAFE_SELECTOR_REASON =
  'cannot be a selector of the block: every comma-separated selector must contain "&", and the text must be safe CSS (no ";", "{", "}", "\\", comment, "</", control character, unquoted url( or open quote or bracket)';
