// Converted from select-content.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, motion, shape, spacing } = tokens;
export const selectContent = defineBlock("BHT__SelectContent", {
  backgroundColor: color.surfaceContainer,
  borderRadius: shape.cornerExtraSmall,
  boxShadow: elevation.level2,
  overflow: "hidden",
  children: {
    // Native only: the screen inside the `Modal`, where the options sit as a sheet at the bottom.
    layer: {
      native: { flex: 1, justifyContent: "flex-end", padding: spacing[4] },
    },
    // Native only: a tap outside the sheet closes it.
    backdrop: {
      native: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: color.scrim,
        opacity: 0.32,
      },
    },
    viewport: { padding: spacing[1] },
  },
  variants: {
    open: {
      web: {
        animation: css`select-in ${motion.durationShort3} ${motion.easingStandardDecelerate}`,
      },
    },
    closed: {
      web: {
        animation: css`select-out ${motion.durationShort2} ${motion.easingStandardAccelerate}`,
      },
    },
  },
  web: {
    zIndex: "var(--z-dropdown, 450)",
    minWidth: "var(--radix-select-trigger-width)",
    maxHeight: "var(--radix-select-content-available-height)",
    "@keyframes select-in": {
      from: { opacity: 0, transform: "translateY(-0.25rem)" },
      to: { opacity: 1, transform: "translateY(0)" },
    },
    "@keyframes select-out": {
      from: { opacity: 1, transform: "translateY(0)" },
      to: { opacity: 0, transform: "translateY(-0.25rem)" },
    },
  },
  native: { maxHeight: "60%" },
});
