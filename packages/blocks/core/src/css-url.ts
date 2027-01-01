import { isControlCharacter } from "./unsafe-css.js";

/** What `isUnsafeCss` refuses in a quoted URL, besides a control character: a backslash, a quote (either kind), a brace, an asterisk, a parenthesis and a `<` (a `;` is accepted there, so it is kept). */
const REFUSED = "\\\"'{}*()<";

/** `character` as a percent escape when `isUnsafeCss` would refuse it in a quoted URL, else as it is. */
const encodeUnsafe = (character: string): string => {
  const code = character.charCodeAt(0);

  return REFUSED.includes(character) || isControlCharacter(character)
    ? `%${code.toString(16).toUpperCase().padStart(2, "0")}`
    : character;
};

/**
 * A URL as a CSS `url("…")` value, for a custom property a component sets through `vars`: the value is quoted,
 * and a backslash, a quote (either kind), a brace, an asterisk, a parenthesis, a `<` and a control character are percent-encoded (so the result always passes `isUnsafeCss`; a `;` is kept, since the check accepts it inside a quoted URL and encoding it could change the URL), so a space in the URL
 * stays inside the string and cannot end the value or add a declaration to the element's `style`.
 *
 * @param value The URL, as the content gave it.
 * @returns `url("…")` with the value escaped.
 * @example
 * ```ts
 * cssUrl("https://cdn.example.com/a (1).jpg"); // url("https://cdn.example.com/a %281%29.jpg")
 * cssUrl('a.jpg");color:red'); // url("a.jpg%22%29;color:red")
 * cssUrl("data:image/png;base64,AAAA"); // url("data:image/png;base64,AAAA")
 * ```
 */
export const cssUrl = (value: string): string =>
  `url("${[...value].map(encodeUnsafe).join("")}")`;
