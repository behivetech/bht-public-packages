// Converted from checkbox.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, state } = tokens;
export const checkbox = defineBlock("BHT__Checkbox", {
  position: "relative",
  width: "1rem",
  height: "1rem",
  flexShrink: 0,
  border: [2, "solid", color.onSurfaceVariant],
  borderRadius: 2,
  backgroundColor: "transparent",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  a11y: { role: "checkbox", checked: false },
  children: {
    indicator: {
      a11y: { hidden: true },
      // Shown only over the checked or indeterminate fill (primary or error), which the check, reading one variant
      // alone over the base, never sees under it: the package declares the node `notText`.
      color: color.onPrimary,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: "0.625rem",
      height: "0.625rem",
      // The glyph is text on native, sized for the 20 dp box.
      native: { width: 12, height: 12, fontSize: 12, lineHeight: 12 },
    },
    // The web's check or dash drawn inside the indicator, sized to it. Native draws a text glyph and has no such node.
    icon: { width: "100%", height: "100%" },
  },
  states: {
    hover: {
      unless: { states: ["disabled"] },
      pseudo: { after: { opacity: state.hoverOpacity } },
    },
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
      pseudo: { after: { opacity: state.focusOpacity } },
    },
    pressed: {
      unless: { states: ["disabled"] },
      pseudo: { after: { opacity: state.pressedOpacity } },
    },
    disabled: { web: { opacity: 0.5, cursor: "not-allowed" } },
  },
  pseudo: {
    // The hit area: 24 px at a mouse's precision, so it stays inside the 24 px a stacked checkbox is spaced at and
    // never reaches a neighbor (the 48 px it had took the click from whatever sat within 24 px of the box); 48 px
    // at a touch's (`pointer: coarse`), where a list stacking checkboxes gives each one 48 px of room.
    before: {
      web: {
        width: "24px",
        height: "24px",
        content: '""',
        position: "absolute",
        top: "50%",
        left: "50%",
        translate: "-50% -50%",
      },
    },
    after: {
      opacity: 0,
      web: {
        content: '""',
        position: "absolute",
        top: "50%",
        left: "50%",
        translate: "-50% -50%",
        width: "2.5rem",
        height: "2.5rem",
        borderRadius: shape.cornerFull,
        background: "currentColor",
        pointerEvents: "none",
        transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
      },
    },
  },
  variants: {
    checked: {
      a11y: { checked: true },
      backgroundColor: color.primary,
      borderColor: color.primary,
      // `color` is the state layer's tint, never text: the package declares the node `notText`, so the contrast check does not read it as text.
      web: { color: color.primary },
    },
    indeterminate: {
      a11y: { checked: "mixed" },
      backgroundColor: color.primary,
      borderColor: color.primary,
      web: { color: color.primary },
    },
    invalid: {
      a11y: { invalid: true },
      borderColor: color.error,
      web: { color: color.error },
    },
    // Native only: a checkbox that cannot be pressed is dimmed and announced as disabled (the web's `:disabled`).
    disabled: { a11y: { disabled: true }, native: { opacity: 0.5 } },
    // A checked or indeterminate `invalid` checkbox takes the error fill. A block has no compound variant, so the
    // renderers turn this one on for that case.
    invalidFilled: {
      backgroundColor: color.error,
      borderColor: color.error,
      children: { indicator: { color: color.onError } },
    },
  },
  web: {
    "@media (pointer: coarse)": {
      pseudo: { before: { web: { width: "48px", height: "48px" } } },
    },
    color: color.onSurfaceVariant,
    cursor: "pointer",
    transition: css`background ${motion.durationShort3} ${motion.easingStandard}, border-color ${motion.durationShort3} ${motion.easingStandard}`,
  },
  // Native: a 20 dp box (16 dp, the web's size at a mouse's precision, is too small to see and to hit with a
  // finger) in a 44 dp target that `hitSlop` reaches, with no room taken in the layout. React Native never
  // extends a hit area past the parent's bounds, so the parent gives the room where the box sits at its edge.
  // Press feedback is here too (the state layer is web-only).
  native: {
    width: "1.25rem",
    height: "1.25rem",
    hitSlop: 12,
    states: { pressed: { opacity: 0.7 } },
  },
});
