/** The static MD3 tables the full `tokens.scss` is built from: roles, type scale, elevation, shape, motion and state layers. */

/** The MD3 color roles emitted per scheme, in output order, as camelCase `MaterialDynamicColors` keys. */
export const ROLES = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "onSecondary",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiary",
  "onTertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "error",
  "onError",
  "errorContainer",
  "onErrorContainer",
  "background",
  "onBackground",
  "surface",
  "onSurface",
  "surfaceVariant",
  "onSurfaceVariant",
  "surfaceDim",
  "surfaceBright",
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "outline",
  "outlineVariant",
  "inverseSurface",
  "inverseOnSurface",
  "inversePrimary",
  "scrim",
  "shadow",
];

/**
 * Color roles that are one fixed value in both schemes and that MD3's dynamic colors do not define, as
 * `[role, hex]` pairs emitted after `ROLES`. `onScrim` is the text and icon color over an image under a scrim
 * (a hero banner's headline): white whatever the scheme, as `scrim` is black.
 */
export const FIXED_ROLES = [["onScrim", "#ffffff"]];

/**
 * `--color-on-scrim-outline`: the outline of a control drawn over an image under a scrim (a hero banner's
 * secondary call-to-action), `onScrim` at 70%, one value in both modes. Written resolved, as `rgba()`, because
 * native has no `color-mix()`; a brand sheet re-points it with its `onScrim`.
 */
export const ON_SCRIM_OUTLINE = (() => {
  const [r, g, b] = [1, 3, 5].map((at) =>
    Number.parseInt(FIXED_ROLES[0][1].slice(at, at + 2), 16),
  );
  return `rgba(${r}, ${g}, ${b}, 0.7)`;
})();

/**
 * MD3's type scale. Sizes and line heights are specified in sp; they are
 * emitted as rem so they answer the reader's font-size preference rather than
 * overriding it.
 *
 * Letter spacing is specified in px but emitted in **em**, because tracking has
 * to scale with the text it tracks — a fixed 0.5px is loose at 11px and
 * invisible at 57px. The em value is the spec's px divided by the role's own
 * size, so the rendered result matches MD3 at the default root size and stays
 * proportional away from it.
 */
export const TYPE_SCALE = [
  ["display-large", 57, 64, 400, -0.25],
  ["display-medium", 45, 52, 400, 0],
  ["display-small", 36, 44, 400, 0],
  ["headline-large", 32, 40, 400, 0],
  ["headline-medium", 28, 36, 400, 0],
  ["headline-small", 24, 32, 400, 0],
  ["title-large", 22, 28, 400, 0],
  ["title-medium", 16, 24, 500, 0.15],
  ["title-small", 14, 20, 500, 0.1],
  ["body-large", 16, 24, 400, 0.5],
  ["body-medium", 14, 20, 400, 0.25],
  ["body-small", 12, 16, 400, 0.4],
  ["label-large", 14, 20, 500, 0.1],
  ["label-medium", 12, 16, 500, 0.5],
  ["label-small", 11, 16, 500, 0.5],
];

/** MD3 elevation. Kept in px: these are shadow *geometry*, not text metrics. */
export const ELEVATION = [
  ["0", "none"],
  ["1", "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)"],
  ["2", "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)"],
  ["3", "0 1px 3px 0 rgba(0, 0, 0, 0.3), 0 4px 8px 3px rgba(0, 0, 0, 0.15)"],
  ["4", "0 2px 3px 0 rgba(0, 0, 0, 0.3), 0 6px 10px 4px rgba(0, 0, 0, 0.15)"],
  ["5", "0 4px 4px 0 rgba(0, 0, 0, 0.3), 0 8px 12px 6px rgba(0, 0, 0, 0.15)"],
];

/** Corner radii. Deliberately px — a corner is geometry, not type. */
export const SHAPE = [
  ["none", "0"],
  ["extra-small", "4px"],
  ["small", "8px"],
  ["medium", "12px"],
  ["large", "16px"],
  ["extra-large", "28px"],
  ["full", "9999px"],
];

/** Motion easing curves, named as MD3 names them. */
export const EASING = [
  ["standard", "cubic-bezier(0.2, 0, 0, 1)"],
  ["standard-accelerate", "cubic-bezier(0.3, 0, 1, 1)"],
  ["standard-decelerate", "cubic-bezier(0, 0, 0, 1)"],
  ["emphasized", "cubic-bezier(0.2, 0, 0, 1)"],
  ["emphasized-accelerate", "cubic-bezier(0.3, 0, 0.8, 0.15)"],
  ["emphasized-decelerate", "cubic-bezier(0.05, 0.7, 0.1, 1)"],
  ["linear", "linear"],
];

/** Motion durations, named as MD3 names them. */
export const DURATION = [
  ["short-1", "50ms"],
  ["short-2", "100ms"],
  ["short-3", "150ms"],
  ["short-4", "200ms"],
  ["medium-1", "250ms"],
  ["medium-2", "300ms"],
  ["medium-3", "350ms"],
  ["medium-4", "400ms"],
  ["long-1", "450ms"],
  ["long-2", "500ms"],
  ["long-3", "550ms"],
  ["long-4", "600ms"],
  ["extra-long-1", "700ms"],
  ["extra-long-2", "800ms"],
  ["extra-long-3", "900ms"],
  ["extra-long-4", "1000ms"],
];

/**
 * State-layer opacities. MD3 expresses interaction as a translucent overlay of
 * the *content* color over the container, which is why a themed component needs
 * no per-variant hover color at all — the same rule works on every surface and
 * re-themes for free. Hardcoding `rgba(247, 179, 52, 0.1)` is what this
 * replaces.
 */
export const STATE_LAYER = [
  ["hover", "0.08"],
  ["focus", "0.1"],
  ["pressed", "0.1"],
  ["dragged", "0.16"],
];

/** Display and headline roles use the heading face and weight; every other role uses the body's. */
export const isHeadingRole = (name) =>
  name.startsWith("display") || name.startsWith("headline");

/**
 * The default theme's toast stripes, `[status, Light, Dark]`. A toast sits on
 * `inverse-surface`, so Dark wants the deep tone (MD3 tone 40) and Light the
 * lighter one; each is at least 3:1 against `inverse-surface` in its mode. Light
 * success, warning and info are the status aliases themselves, so an app that
 * overrides `--color-success`, `--color-warning` or `--color-info` still reaches the Light stripe.
 */
export const STRIPES = [
  ["success", "var(--color-success)", "#006d3c"],
  ["warning", "var(--color-warning)", "#944b00"],
  ["info", "var(--color-info)", "#005a96"],
  ["error", "#ff5449", "#ba1a1a"],
];

/**
 * The vivid status tones, `[status, tone]`: `--color-success`, `--color-warning` and `--color-info` (a blue, so info never reads as the error red or the tertiary pink), one value in both modes (the
 * compatibility sheet declares them, and a brand sheet re-points them). They are a stripe or a border, never text:
 * about 2:1 on a light surface, which is why the text and the icons use `STATUS_TEXT` below.
 */
export const STATUS_TONE = [
  ["success", "#48bb78"],
  ["warning", "#ed8936"],
  ["info", "#4299e1"],
];

/**
 * The status colors as text and as a graphic, `[status, Light, Dark, tint]`: `--color-success-text`,
 * `--color-warning-text` and `--color-info-text`, and the `tint` (`--color-success-surface`, the same in both modes: 15% of the vivid tone) a
 * Badge sits on. `--color-success` and `--color-warning` are one vivid tone in both modes, which reads on a dark
 * surface (7.7:1 on `surface`) but is about 2:1 on a light one, so a Badge's text or a Notice's icon uses these.
 * Light success is the deep tone of the same hue (the stripe's Dark value), the others are tones picked to pass: each is
 * at least 4.5:1 as text on every plain surface from `surface` through `surface-container-highest`, and on the 15%
 * tint a Badge sits on over each of them, `surface-container-highest` included (Light success 4.53:1, Light warning
 * 4.59:1, Dark success 4.52:1, Dark warning 4.53:1 there; the rest are higher).
 */
export const STATUS_TEXT = [
  ["success", "#006d3c", "#64c58d", "rgba(72, 187, 120, 0.15)"],
  ["warning", "#914a00", "#f09f5b", "rgba(237, 137, 54, 0.15)"],
  ["info", "#005a96", "#9ecaff", "rgba(66, 153, 225, 0.15)"],
];

/**
 * Glow colors, `[name, Light, Dark]`, for the soft halo an object (a card, a
 * tile) throws on hover. A glow never sits on text. Light is `transparent`: a
 * halo on a light surface only muddies the edge, which #178 approved. Dark is
 * the brand violet at 55%, the strength of the gallery thumbnail glow so the halo reads on the dark surface.
 */
export const GLOWS = [["violet", "transparent", "#bc13fe8c"]];

/** The spacing scale, `[step, rem]`: `--spacing-<step>`. The compatibility sheet and the token modules both read it. */
export const SPACING = [
  ["1", "0.25rem"],
  ["2", "0.5rem"],
  ["3", "0.75rem"],
  ["4", "1rem"],
  ["5", "1.25rem"],
  ["6", "1.5rem"],
  ["8", "2rem"],
  ["10", "2.5rem"],
  ["12", "3rem"],
  ["16", "4rem"],
  ["20", "5rem"],
  ["24", "6rem"],
];

/**
 * The `min-width` breakpoints, `[name, rem, mixin]`: `$breakpoint-<name>` and `@mixin <mixin>` in
 * `breakpoints.scss`, and `breakpoints.<name>` in px (dp on native) in `breakpoints.ts`. The mixin of
 * `2xl` is `xxl` because a Sass identifier cannot start with a digit.
 */
export const BREAKPOINTS = [
  ["sm", "40rem", "sm"],
  ["md", "48rem", "md"],
  ["lg", "64rem", "lg"],
  ["xl", "80rem", "xl"],
  ["2xl", "96rem", "xxl"],
];

/** The default families: the sheet's stacks and the first family of each, which is what native uses. */
export const FONTS = {
  body: {
    stack: '"Inter", system-ui, -apple-system, sans-serif',
    first: "Inter",
  },
  heading: {
    stack: '"Inter", system-ui, -apple-system, sans-serif',
    first: "Inter",
  },
  mono: {
    stack: '"JetBrains Mono", "Fira Code", monospace',
    first: "JetBrains Mono",
  },
};
