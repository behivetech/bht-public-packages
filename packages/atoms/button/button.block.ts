// Converted from button.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
const buttonLabelColor = hook("button-label-color", color.primary);
export const button = defineBlock("BHT__Button", {
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: spacing[2],
  border: [1, "solid", "transparent"],
  borderRadius: shape.cornerFull,
  fontFamily: type.labelLarge.font,
  fontSize: type.labelLarge.size,
  fontWeight: type.labelLarge.weight,
  lineHeight: type.labelLarge.lineHeight,
  letterSpacing: type.labelLarge.tracking,
  textDecorationLine: "none",
  // The floor of the default size (`md`). A button always carries a size variant, which sets its own; the base
  // says it too so the target has a size the build can read with no variant on.
  minHeight: "2.5rem",
  minWidth: "2.5rem",
  a11y: { role: "button" },
  children: {
    label: { display: "inline-flex", alignItems: "center" },
    spinner: {
      borderRadius: shape.cornerFull,
      a11y: { hidden: true },
      // `1em` and `currentColor` do not exist on native; the spinner is an ActivityIndicator there.
      web: {
        display: "inline-block",
        width: "1em",
        height: "1em",
        border: "2px solid currentColor",
        borderTopColor: "transparent",
        animation: "button-spin 0.6s linear infinite",
      },
      native: { width: 16, height: 16 },
    },
    // Native only: the web's state layer (`::after`): a view over the whole button in the label's color (each
    // variant gives it), shown while the button is pressed and clipped to its shape (the root's `overflow`). That
    // color is a tint, never text: the package declares the node `notText`.
    pressedLayer: {
      native: { position: "absolute", inset: 0, opacity: 0 },
    },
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
    // native's pressed layer is the child; the web's is the `::after` state layer
    pressed: {
      unless: { states: ["disabled"] },
      pseudo: { after: { opacity: state.pressedOpacity } },
      children: { pressedLayer: { opacity: state.pressedOpacity } },
    },
    disabled: {
      web: { opacity: 0.45, cursor: "not-allowed", pointerEvents: "none" },
    },
  },
  pseudo: {
    // the state layer: the label's color over the whole button, shown while it is hovered, focused or pressed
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
    // the hit area: exactly the button's own box with a mouse, so it never reaches a neighbor; 48 px high on a
    // touch screen (`pointer: coarse`), where a list stacking buttons gives each one 48 px of room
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
  variants: {
    sm: {
      padding: [spacing[1], spacing[3]],
      minHeight: "2rem",
      minWidth: "2rem",
    },
    md: {
      padding: [spacing[2], spacing[5]],
      minHeight: "2.5rem",
      minWidth: "2.5rem",
    },
    lg: {
      fontSize: type.titleMedium.size,
      padding: [spacing[3], spacing[6]],
      minHeight: "3rem",
      minWidth: "3rem",
    },
    // A floor for a button that should not shrink to a short label (a pair of answers side by side). Listed
    // after the sizes so its floor wins over theirs.
    wide: { minWidth: "8.25rem" },
    // The label sits at the start edge of a button the caller stretched wider than it, not in the middle.
    alignStart: { justifyContent: "flex-start" },
    primary: {
      backgroundColor: color.primary,
      color: color.onPrimary,
      borderColor: "transparent",
      children: {
        pressedLayer: { native: { backgroundColor: color.onPrimary } },
      },
    },
    secondary: {
      backgroundColor: "transparent",
      color: buttonLabelColor,
      borderColor: color.outline,
      children: {
        pressedLayer: { native: { backgroundColor: buttonLabelColor } },
      },
    },
    ghost: {
      backgroundColor: "transparent",
      color: buttonLabelColor,
      borderColor: "transparent",
      children: {
        pressedLayer: { native: { backgroundColor: buttonLabelColor } },
      },
    },
    danger: {
      backgroundColor: color.error,
      color: color.onError,
      borderColor: "transparent",
      children: {
        pressedLayer: { native: { backgroundColor: color.onError } },
      },
    },
    iconOnly: {
      padding: 0,
      children: {
        label: {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
    },
    disabled: {
      a11y: { disabled: true },
      opacity: 0.45,
      pointerEvents: "none",
      web: { cursor: "not-allowed" },
    },
    loading: {
      a11y: { busy: true },
      pointerEvents: "none",
      web: { cursor: "wait" },
    },
  },
  web: {
    "@media (pointer: coarse)": {
      pseudo: { before: { web: { minHeight: "48px" } } },
    },
    isolation: "isolate",
    cursor: "pointer",
    whiteSpace: "nowrap",
    userSelect: "none",
    transition: css`background ${motion.durationShort3} ${motion.easingStandard}, color ${motion.durationShort3} ${motion.easingStandard}, border-color ${motion.durationShort3} ${motion.easingStandard}`,
    "@keyframes button-spin": { to: { transform: "rotate(360deg)" } },
  },
  // Native: a 44dp target through `hitSlop`; as wide as its content in a column, as the inline element is on the
  // web (React Native stretches a column's children unless they say otherwise); the pressed layer clipped to its
  // shape, whatever radius it is given.
  native: { hitSlop: 6, alignSelf: "flex-start", overflow: "hidden" },
});
