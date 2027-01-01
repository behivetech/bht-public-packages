// Converted from dropdown-menu-item.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const dropdownMenuItem = defineBlock("BHT__DropdownMenuItem", {
  position: "relative",
  display: "flex",
  alignItems: "center",
  // The row is taller than this already; it states the size of the target the accessibility check reads.
  minHeight: "1.5rem",
  minWidth: "1.5rem",
  padding: [spacing[2], spacing[3]],
  borderRadius: shape.cornerExtraSmall,
  fontFamily: type.labelLarge.font,
  fontSize: type.labelLarge.size,
  fontWeight: type.labelLarge.weight,
  lineHeight: type.labelLarge.lineHeight,
  letterSpacing: type.labelLarge.tracking,
  color: color.onSurface,
  // A plain item. Radix names a choice a `menuitemradio` on the web and the web renderer leaves the role to
  // it; the native renderer names a choice a `radio`.
  a11y: { role: "menuitem" },
  children: {
    icon: {
      display: "inline-flex",
      marginInlineEnd: spacing[3],
      web: { flex: "none" },
    },
    label: { web: { flex: "1 1 auto", minInlineSize: 0 } },
    check: {
      marginInlineStart: spacing[3],
      color: color.primary,
      web: { flex: "none" },
    },
  },
  states: {
    pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: -3,
    },
  },
  variants: {
    highlighted: {
      pseudo: { after: { opacity: state.hoverOpacity } },
      // The pressed layer beats the highlighted one: a variant's rules come after the root's, so it is written here too.
      states: {
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
    },
    checked: {
      a11y: { checked: true },
      backgroundColor: color.secondaryContainer,
      color: color.onSecondaryContainer,
    },
    disabled: {
      a11y: { disabled: true },
      opacity: 0.4,
      pointerEvents: "none",
      web: { cursor: "not-allowed" },
    },
  },
  web: {
    isolation: "isolate",
    cursor: "pointer",
    userSelect: "none",
    outline: "none",
  },
  pseudo: {
    // the state layer, shown while the row is highlighted or pressed
    after: {
      opacity: 0,
      web: {
        content: '""',
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        background: "currentColor",
        pointerEvents: "none",
        transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
      },
    },
  },
  // Native: a 48 dp row, and press feedback (the state layer is web-only).
  native: {
    minHeight: 48,
    minWidth: 48,
    states: { pressed: { opacity: 0.88 } },
  },
});
