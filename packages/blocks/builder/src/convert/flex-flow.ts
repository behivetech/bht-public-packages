const DIRECTIONS = ["row", "row-reverse", "column", "column-reverse"];
const WRAPS = ["nowrap", "wrap", "wrap-reverse"];

/**
 * `flex-flow` as its two longhands, from the words of its value in either order; the one left out is its initial
 * value, as the shorthand sets it (#580). Anything else (a `var()`, a third word, two directions) is `undefined`.
 * Shared by the converter and the CSS comparison, so the two read the shorthand alike.
 */
export const splitFlexFlow = (
  words: readonly string[],
): { readonly direction: string; readonly wrap: string } | undefined => {
  const direction = words.filter((word) => DIRECTIONS.includes(word));
  const wrap = words.filter((word) => WRAPS.includes(word));
  const known =
    words.length > 0 &&
    words.length <= 2 &&
    direction.length + wrap.length === words.length &&
    direction.length <= 1 &&
    wrap.length <= 1;

  return known
    ? { direction: direction[0] ?? "row", wrap: wrap[0] ?? "nowrap" }
    : undefined;
};
