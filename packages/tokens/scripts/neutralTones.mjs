/**
 * The neutral roles `BRAND_NEUTRAL` places by tone, per scheme: `[palette, tone]`
 * with `n` the neutral palette and `nv` the neutral-variant palette. Anything not
 * listed keeps the scheme's own tone (light `surface-container-lowest` and
 * `-highest`, `on-background`, `on-surface`, `on-surface-variant`, `outline`,
 * `outline-variant`, `inverse-on-surface`; dark `inverse-primary`).
 *
 * The dark side is the near-black tier ladder: tone 1 is what lets a small neon
 * violet label reach 4.5:1 on the page itself. The rest are the tones the
 * approved Figma file uses, which sit a step or two off MD3's defaults (light
 * surface 99 rather than 98, dark on-surface 95 rather than 90), so the sheet
 * matches the file token for token.
 */
export const NEUTRAL_TONES = {
  light: {
    background: ["n", 99],
    surface: ["n", 99],
    surfaceBright: ["n", 99],
    surfaceDim: ["n", 88],
    surfaceContainerLow: ["n", 97],
    surfaceContainer: ["n", 95],
    surfaceContainerHigh: ["n", 93],
    surfaceVariant: ["nv", 92],
    inverseSurface: ["n", 10],
  },
  dark: {
    background: ["n", 1],
    surface: ["n", 1],
    surfaceDim: ["n", 1],
    surfaceContainerLowest: ["n", 0],
    surfaceContainerLow: ["n", 3],
    surfaceContainer: ["n", 5],
    surfaceContainerHigh: ["n", 7],
    surfaceContainerHighest: ["n", 9],
    surfaceBright: ["n", 14],
    surfaceVariant: ["nv", 9],
    onBackground: ["n", 95],
    onSurface: ["n", 95],
    onSurfaceVariant: ["nv", 82],
    outline: ["nv", 62],
    outlineVariant: ["nv", 28],
    inverseSurface: ["n", 95],
    inverseOnSurface: ["n", 10],
  },
};
