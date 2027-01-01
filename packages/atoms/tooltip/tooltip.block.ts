// Converted from tooltip.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const tooltip = defineBlock("BHT__Tooltip", {
  children: {
    content: {
      padding: [spacing[1], spacing[2]],
      backgroundColor: color.inverseSurface,
      color: color.inverseOnSurface,
      borderRadius: shape.cornerExtraSmall,
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      maxWidth: "16rem",
      web: {
        zIndex: "var(--z-tooltip, 600)",
        userSelect: "none",
      },
      states: {
        delayedOpen: {
          web: {
            animation: css`tooltip-in ${motion.durationShort3} ${motion.easingStandardDecelerate}`,
          },
        },
      },
      // Native: the bubble is drawn in the overlay layer, which places it against the trigger.
      native: { elevation: 8, minWidth: "6rem", textAlign: "center" },
    },
    arrow: { web: { fill: color.inverseSurface } },
    // A focusable wrapper around a disabled control: a group, so a screen reader announces it as the
    // container of the control it explains (the span's markup carries the role on the web).
    disabledTrigger: {
      a11y: { role: "group" },
      display: "inline-flex",
      position: "relative",
      states: {
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 2,
        },
      },
      // A transparent cover over the disabled control: a disabled control fires no pointer events, so the cover
      // takes the pointer and the wrapper sees the hover. Its z-index keeps it above a child that has a stacking
      // context of its own with an ordinary z-index.
      pseudo: {
        after: {
          inset: 0,
          web: { content: '""', position: "absolute", zIndex: 1 },
        },
      },
    },
  },
  // Native only: the gap between the trigger and the tooltip, on the side the tooltip sits on (the overlay
  // layer places the tooltip against that edge of the trigger).
  variants: {
    sideTop: {
      children: { content: { native: { marginBottom: spacing[2] } } },
    },
    sideBottom: {
      children: { content: { native: { marginTop: spacing[2] } } },
    },
    sideLeft: {
      children: { content: { native: { marginRight: spacing[2] } } },
    },
    sideRight: {
      children: { content: { native: { marginLeft: spacing[2] } } },
    },
  },
  web: {
    "@keyframes tooltip-in": { from: { opacity: 0 }, to: { opacity: 1 } },
  },
});
