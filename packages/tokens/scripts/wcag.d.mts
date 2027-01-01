/**
 * Types for `wcag.mjs`, published as `@behivetech/tokens/wcag`: the blocks builder
 * (`@behivetech/blocks.builder`, issue #570) measures contrast with it.
 */
/** WCAG AA for body text. */
export const MIN_TEXT_CONTRAST: number;
/**
 * Relative luminance of a `#rrggbb` color, 0 (black) to 1 (white).
 *
 * @throws {TypeError} for anything that is not `#` and six hex digits.
 */
export const luminance: (hex: string) => number;
/**
 * Contrast ratio of two `#rrggbb` colors, 1 to 21.
 *
 * @throws {TypeError} when either is not `#` and six hex digits.
 */
export const contrast: (a: string, b: string) => number;
