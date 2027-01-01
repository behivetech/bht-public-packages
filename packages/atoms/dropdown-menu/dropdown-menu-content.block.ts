// Converted from dropdown-menu-content.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, motion, shape, spacing, type } = tokens;
export const dropdownMenuContent = defineBlock("BHT__DropdownMenuContent", {
  minWidth: "11.25rem",
  backgroundColor: color.surfaceContainer,
  borderRadius: shape.cornerExtraSmall,
  boxShadow: elevation.level2,
  padding: spacing[1],
  overflow: "hidden",
  children: {
    // Native only: the button around the trigger, as wide as the trigger, so the menu lines up with it and the rest
    // of the line does not open it.
    opener: { native: { alignSelf: "flex-start" } },
    // Native only: the screen inside the `Modal`, where the menu is placed against its trigger.
    layer: { native: { flex: 1 } },
    // Native only: a tap outside the menu closes it.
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
    heading: {
      padding: [spacing[2], spacing[3]],
      color: color.onSurfaceVariant,
      // smaller than an item, so the heading does not read as one more thing to press
      fontFamily: type.labelSmall.font,
      fontSize: type.labelSmall.size,
      fontWeight: type.labelSmall.weight,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
    },
    separator: {
      marginBlock: spacing[1],
      backgroundColor: color.outlineVariant,
      web: { blockSize: "1px" },
      native: { height: 1 },
    },
  },
  variants: {
    open: {
      web: {
        animation: css`dropdown-menu-in ${motion.durationShort3} ${motion.easingStandardDecelerate}`,
      },
    },
    closed: {
      web: {
        animation: css`dropdown-menu-out ${motion.durationShort2} ${motion.easingStandardAccelerate}`,
      },
    },
    // Native only: the menu is laid out unseen first, so its size is known before it is placed.
    measuring: { native: { opacity: 0 } },
  },
  web: {
    zIndex: "var(--z-dropdown, 450)",
    "@keyframes dropdown-menu-in": {
      from: { opacity: 0, transform: "translateY(-0.25rem)" },
      to: { opacity: 1, transform: "translateY(0)" },
    },
    "@keyframes dropdown-menu-out": {
      from: { opacity: 1, transform: "translateY(0)" },
      to: { opacity: 0, transform: "translateY(-0.25rem)" },
    },
  },
  // native: the renderer gives the offsets and the room it has, from where the trigger is
  native: { position: "absolute", maxWidth: "100%" },
});
