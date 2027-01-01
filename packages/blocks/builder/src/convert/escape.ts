/** A text as it is written in a regular expression, so a class name matches itself. */
export const escape = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
