// Converted from select.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const select = defineBlock("BHT__Select", {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
  width: "100%",
  minHeight: "2.5rem",
  padding: [spacing[2], spacing[3]],
  fontFamily: type.bodyLarge.font,
  fontSize: type.bodyLarge.size,
  fontWeight: type.bodyLarge.weight,
  lineHeight: type.bodyLarge.lineHeight,
  letterSpacing: type.bodyLarge.tracking,
  color: color.onSurface,
  backgroundColor: "transparent",
  border: [1, "solid", color.outline],
  borderRadius: shape.cornerExtraSmall,
  textAlign: "left",
  // The control is named where it is rendered (a `<label for>` or the consumer's `aria-label` on the web, an
  // `accessibilityLabel` on native), so each renderer says `named: true`.
  a11y: { role: "combobox" },
  children: {
    // Native only: the chosen option's label, or the placeholder, which takes the width the chevron leaves.
    value: { native: { flex: 1 } },
    // Native only: the chosen option's swatch, before its label.
    swatch: { native: { marginRight: spacing[2] } },
    chevron: {
      width: "0.75rem",
      height: "0.75rem",
      flexShrink: 0,
      color: color.onSurfaceVariant,
      web: {
        transition: css`transform ${motion.durationShort3} ${motion.easingStandard}`,
      },
      // The glyph is text on native, not the web's svg: a 1rem box whose line holds the whole glyph (a 0.75rem
      // box under a 16 dp line cut it to a dot), centered.
      native: {
        width: "1rem",
        height: "1rem",
        fontSize: 12,
        lineHeight: 16,
        textAlign: "center",
      },
    },
  },
  states: {
    hover: {
      unless: { states: ["focusVisible"], variants: ["disabled", "open"] },
      web: { borderColor: color.onSurface },
    },
    focusVisible: {
      borderColor: color.primary,
      outlineWidth: 2,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
      web: { boxShadow: css`inset 0 0 0 1px ${color.primary}` },
    },
  },
  variants: {
    placeholder: { color: color.onSurfaceVariant },
    open: {
      borderColor: color.primary,
      children: { chevron: { web: { transform: "rotate(180deg)" } } },
      web: {
        outline: "none",
        boxShadow: css`inset 0 0 0 1px ${color.primary}`,
      },
    },
    disabled: {
      a11y: { disabled: true },
      opacity: 0.45,
      web: { cursor: "not-allowed" },
    },
    invalid: {
      a11y: { invalid: true },
      borderColor: color.error,
      states: {
        hover: {
          unless: {
            states: ["focusVisible"],
            variants: ["disabled", "open"],
          },
          web: { borderColor: color.onErrorContainer },
        },
        focusVisible: {
          borderColor: color.error,
          outlineColor: color.error,
          web: { boxShadow: css`inset 0 0 0 1px ${color.error}` },
        },
      },
    },
    // An invalid, open select keeps the error border and ring. A block has no compound variant, so the renderer
    // turns this one on for that case.
    invalidOpen: {
      borderColor: color.error,
      web: { boxShadow: css`inset 0 0 0 1px ${color.error}` },
    },
  },
  web: {
    "@media (pointer: coarse)": {
      pseudo: { before: { web: { minHeight: "48px" } } },
    },
    cursor: "pointer",
    transition: css`border-color ${motion.durationShort3} ${motion.easingStandard}, box-shadow ${motion.durationShort3} ${motion.easingStandard}`,
  },
  pseudo: {
    // The hit area: exactly the control's own box with a mouse, so it never reaches a neighbor; 48 px high on a
    // touch screen (`pointer: coarse`), where a list stacking them gives each one 48 px of room.
    before: {
      height: "100%",
      web: {
        content: '""',
        position: "absolute",
        left: 0,
        right: 0,
        top: "50%",
        translate: "0 -50%",
      },
    },
  },
  // Native: a 44 dp target, and press feedback (the hover layer is web-only).
  native: { minHeight: "2.75rem", states: { pressed: { opacity: 0.88 } } },
});
