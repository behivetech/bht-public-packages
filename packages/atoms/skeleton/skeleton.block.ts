// Converted from skeleton.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, spacing } = tokens;
export const skeleton = defineBlock("BHT__Skeleton", {
  maxWidth: "100%",
  children: {
    // Native only: the last of several lines is shorter (the web's `:last-child:not(:only-child)` rule).
    lineShort: { native: { width: "60%" } },
    line: {
      height: "0.875rem",
      backgroundColor: color.outlineVariant,
      borderRadius: shape.cornerExtraSmall,
      media: { reducedMotion: { web: { animation: "none" } } },
      // The web's rules for several lines; native stacks them with the root's `gap` and a `lineShort` box.
      nth: {
        notFirst: { marginTop: spacing[2] },
        lastOfMany: { width: "60%" },
      },
      web: {
        display: "block",
        animation: "skeleton-pulse 1.4s ease-in-out infinite",
      },
    },
  },
  // The three shapes share one pulse and one color (outline-variant, dark enough that the half-opacity pulse dims
  // to a light grey on a white page, not to white); each states its own final size and radius, so the file
  // needs no rule that depends on the order of two modifiers (only one is ever on).
  variants: {
    // the plain block, drawn as lines: no rule of its own, but the class `BHT__Skeleton--text` stays on it
    text: {},
    heading: {
      backgroundColor: color.outlineVariant,
      borderRadius: shape.cornerExtraSmall,
      media: { reducedMotion: { web: { animation: "none" } } },
      web: {
        animation: "skeleton-pulse 1.4s ease-in-out infinite",
        width: "var(--skeleton-width, 40%)",
        height: "var(--skeleton-height, 1.75rem)",
      },
      native: { width: "40%", height: "1.75rem" },
    },
    rect: {
      backgroundColor: color.outlineVariant,
      borderRadius: shape.cornerMedium,
      media: { reducedMotion: { web: { animation: "none" } } },
      web: {
        animation: "skeleton-pulse 1.4s ease-in-out infinite",
        height: "var(--skeleton-height, 8rem)",
      },
      native: { height: "8rem" },
    },
    circle: {
      backgroundColor: color.outlineVariant,
      borderRadius: shape.cornerFull,
      media: { reducedMotion: { web: { animation: "none" } } },
      web: {
        animation: "skeleton-pulse 1.4s ease-in-out infinite",
        width: "var(--skeleton-width, 2.5rem)",
        height: "var(--skeleton-height, 2.5rem)",
      },
      native: { width: "2.5rem", height: "2.5rem" },
    },
  },
  // Native stacks the lines with a gap (the web's `line + line` margin); size a shape through `style`.
  native: { gap: spacing[2] },
  web: {
    display: "block",
    width: "var(--skeleton-width, 100%)",
    "@keyframes skeleton-pulse": {
      "0%, 100%": { opacity: 1 },
      "50%": { opacity: 0.5 },
    },
  },
});
