// Converted from toggle.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, state } = tokens;
export const toggle = defineBlock("BHT__Toggle", {
  position: "relative",
  width: "2.75rem",
  height: "1.5rem",
  backgroundColor: color.surfaceContainerHighest,
  borderRadius: shape.cornerFull,
  padding: 0,
  flexShrink: 0,
  // Radix gives the same role on the web.
  a11y: { role: "switch" },
  children: {
    thumb: {
      position: "absolute",
      top: "0.1875rem",
      left: "0.1875rem",
      width: "1.125rem",
      height: "1.125rem",
      backgroundColor: color.outline,
      borderRadius: shape.cornerFull,
      pointerEvents: "none",
      web: {
        display: "block",
        transition: css`transform ${motion.durationShort3} ${motion.easingStandard}, background ${motion.durationShort3} ${motion.easingStandard}`,
      },
      pseudo: {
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
            transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
          },
        },
      },
      // Inside the track's 2 dp border, which is the web's inset ring: the same 3 dp from the track's edge.
      native: { top: "0.0625rem", left: "0.0625rem" },
    },
  },
  states: {
    hover: {
      unless: { states: ["disabled"] },
      children: {
        thumb: { pseudo: { after: { opacity: state.hoverOpacity } } },
      },
    },
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
      children: {
        thumb: { pseudo: { after: { opacity: state.focusOpacity } } },
      },
    },
    pressed: {
      unless: { states: ["disabled"] },
      children: {
        thumb: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
    },
    disabled: { web: { opacity: 0.5, cursor: "not-allowed" } },
  },
  variants: {
    checked: {
      a11y: { checked: true },
      backgroundColor: color.primary,
      boxShadow: "none",
      children: {
        thumb: {
          backgroundColor: color.onPrimary,
          web: { transform: "translateX(1.25rem)" },
          // The web slides the thumb with `transform`; native moves it 20 dp along the track by its offset.
          native: { left: "1.3125rem" },
        },
      },
      web: { color: color.primary },
      native: { borderColor: color.primary },
    },
    // Native only: a disabled switch is dimmed (the web's `:disabled`).
    disabled: { a11y: { disabled: true }, native: { opacity: 0.5 } },
    invalid: {
      a11y: { invalid: true },
      outlineWidth: 1,
      outlineStyle: "solid",
      outlineColor: color.error,
      outlineOffset: 1,
      // The error outline is written after the root's focus ring and would replace it: a focused invalid toggle
      // shows the same ring as a valid one.
      states: {
        focusVisible: {
          outlineWidth: 3,
          outlineColor: color.primary,
          outlineOffset: 2,
        },
      },
      web: {
        // The state layer's tint (`currentColor`), not a text color: the package declares the root and the thumb `notText`, so the contrast check does not read it as text on the thumb.
        color: color.error,
      },
    },
    // An invalid, checked toggle takes the error fill. A block has no compound variant, so the web renderer turns
    // this one on for that case; native keeps the invalid look it has.
    invalidChecked: {
      backgroundColor: color.error,
      children: { thumb: { backgroundColor: color.onError } },
    },
  },
  web: {
    "@media (pointer: coarse)": {
      pseudo: { before: { web: { minHeight: "48px" } } },
    },
    // The state layer's tint (`currentColor`), not a text color: the package declares the root and the thumb `notText`, so the contrast check does not read it as text on the thumb.
    color: color.onSurfaceVariant,
    border: "none",
    boxShadow: css`inset 0 0 0 2px ${color.outline}`,
    cursor: "pointer",
    transition: css`background ${motion.durationShort3} ${motion.easingStandard}, box-shadow ${motion.durationShort3} ${motion.easingStandard}`,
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
  // Native: the web's inset ring is the track's border. The track is 44 by 24 dp in a 44 by 44 dp target that
  // `hitSlop` reaches above and below, with no room taken in the layout (React Native never extends a hit area
  // past the parent's bounds, so the parent gives the room where the track sits at its edge).
  native: {
    border: [2, "solid", color.outline],
    hitSlop: { top: 10, bottom: 10 },
  },
});
