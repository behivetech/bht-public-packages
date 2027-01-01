// Converted from select-item.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const selectItem = defineBlock("BHT__SelectItem", {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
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
  // Radix gives the same role on the web.
  a11y: { role: "option" },
  children: {
    // Native only: the swatch and the label side by side, before the indicator.
    main: {
      native: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
      },
    },
    // Native only: the label is a `Text`, which takes the row's text styles.
    label: { native: { flexShrink: 1 } },
    indicator: {
      width: "0.75rem",
      height: "0.75rem",
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      // The check is text on native, not the web's svg.
      native: { fontSize: 12, lineHeight: 12 },
    },
    // The web's check, an svg sized to the indicator. Native draws a text glyph and has no such node.
    icon: { width: "100%", height: "100%" },
    swatch: {
      display: "inline-flex",
      alignItems: "center",
      marginInlineEnd: spacing[2],
      web: { verticalAlign: "middle" },
    },
  },
  states: {
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: -3,
    },
    pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
  },
  pseudo: {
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
  variants: {
    highlighted: {
      pseudo: { after: { opacity: state.hoverOpacity } },
      // The pressed layer beats the highlighted one: variants come after the root's rules, so it is written here too, with one more class, to keep winning.
      states: {
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
    },
    selected: {
      a11y: { selected: true },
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
  // Native: a 48 dp row, and press feedback (the state layer is web-only).
  native: {
    minHeight: 48,
    minWidth: 48,
    states: { pressed: { opacity: 0.88 } },
  },
});
