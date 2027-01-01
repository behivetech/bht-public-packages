/**
 * WCAG 2 relative luminance and contrast for `#rrggbb` colors, in one place so
 * the generator, the Figma checker, the tests and the blocks builder all
 * measure the same way. Published as `@behivetech/tokens/wcag`.
 */

/** WCAG AA for body text. */
export const MIN_TEXT_CONTRAST = 4.5;

/** The one form a color is read in: `#` and six hex digits. */
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const BYTE_MAX = 255;
const LINEAR_CUTOFF = 0.04045;
const LINEAR_DIVISOR = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA_DIVISOR = 1.055;
const GAMMA = 2.4;
const FLARE = 0.05;
/** Bit shift of each sRGB channel in the packed integer, and its luminance weight. */
const SRGB_CHANNELS = [
  [16, 0.2126],
  [8, 0.7152],
  [0, 0.0722],
];

/**
 * Relative luminance of a `#rrggbb` color, 0 (black) to 1 (white).
 *
 * @throws {TypeError} for anything else (`#rgb`, a color with alpha, a name):
 * read as six digits it would give a number that looks right and is not.
 */
export const luminance = (hex) => {
  if (typeof hex !== "string" || !HEX_COLOR.test(hex)) {
    throw new TypeError(
      `Expected a color as # and six hex digits, got ${JSON.stringify(hex)}`,
    );
  }
  const packed = Number.parseInt(hex.slice(1), 16);
  return SRGB_CHANNELS.reduce((sum, [shift, weight]) => {
    const channel = ((packed >> shift) & 0xff) / BYTE_MAX;
    const linear =
      channel <= LINEAR_CUTOFF
        ? channel / LINEAR_DIVISOR
        : ((channel + GAMMA_OFFSET) / GAMMA_DIVISOR) ** GAMMA;
    return sum + weight * linear;
  }, 0);
};

/**
 * Contrast ratio of two `#rrggbb` colors, 1 to 21.
 *
 * @throws {TypeError} when either is not `#` and six hex digits.
 */
export const contrast = (a, b) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + FLARE) / (darker + FLARE);
};
