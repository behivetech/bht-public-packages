/**
 * A text as a double-quoted JavaScript string literal on one line: quotes, backslashes and every control
 * character are escaped, and so are the line and paragraph separators, which end a line in JavaScript.
 * Every piece of stylesheet text the converter writes into a string goes through it.
 */
export const stringLiteral = (text: string): string =>
  JSON.stringify(text).replace(
    /[\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16)}`,
  );

/**
 * A text as the literal part of a template literal: the backslash, the backtick and `${` are escaped so the
 * text can never close the template or open an expression. The `css` tag keeps the raw text, so a part with a
 * backslash is never written here (the reader keeps such a value as a string); this is the second guard.
 */
export const templatePart = (text: string): string =>
  text.replace(/\\|`|\$\{/g, (found) => `\\${found}`);

/** Whether a template literal would not read back as the same text: a backslash, a backtick, `${` or a carriage return. */
export const unsafeInTemplate = (text: string): boolean =>
  /[\\`\r]|\$\{/.test(text);
