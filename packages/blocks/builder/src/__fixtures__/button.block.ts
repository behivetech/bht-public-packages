/**
 * A worked example of the block format, with the imports of the package. Its expected CSS and native
 * output are `expected/button.css.txt` and `expected/button.native.txt`: keep the three equal.
 */
import { css, defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, spacing, shape, type, state, motion } = tokens;

// The one public styling hook of the component: `--button-label-color`, defaulting to `primary`.
const labelColor = hook("button-label-color", color.primary);

export const button = defineBlock("BHT__Button", {
  // root: always-on declarations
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
  },

  states: {
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.secondary,
      outlineOffset: 2,
    },
  },

  variants: {
    // sizes: `minWidth` equals `minHeight` so an icon-only button is square without a compound rule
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

    primary: {
      backgroundColor: color.primary,
      color: color.onPrimary,
      borderColor: "transparent",
    },
    secondary: {
      backgroundColor: "transparent",
      color: labelColor,
      borderColor: color.outline,
    },
    ghost: {
      backgroundColor: "transparent",
      color: labelColor,
      borderColor: "transparent",
    },
    danger: {
      backgroundColor: color.error,
      color: color.onError,
      borderColor: "transparent",
    },

    // a variant that restyles a child: the label, only while the root carries `--icon-only`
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
      opacity: 0.45,
      pointerEvents: "none",
      a11y: { disabled: true },
      web: { cursor: "not-allowed" },
    },
    loading: {
      pointerEvents: "none",
      a11y: { busy: true },
      web: { cursor: "wait" },
    },
  },

  // The state layer, the touch target and the rest of what CSS can say and native cannot.
  web: {
    cursor: "pointer",
    whiteSpace: "nowrap",
    userSelect: "none",
    isolation: "isolate",
    transition: css`background ${motion.durationShort3} ${motion.easingStandard}, color ${motion.durationShort3} ${motion.easingStandard}, border-color ${motion.durationShort3} ${motion.easingStandard}`,
    "&::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: "inherit",
      background: "currentColor",
      opacity: 0,
      pointerEvents: "none",
      transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
    },
    "&:hover:not(:disabled)::after": { opacity: state.hoverOpacity },
    "&:focus-visible::after": { opacity: state.focusOpacity },
    "&:active:not(:disabled)::after": { opacity: state.pressedOpacity },
    "&::before": {
      content: '""',
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      translate: "0 -50%",
      height: "100%",
      minHeight: "48px",
    },
    "&:disabled": {
      opacity: 0.45,
      cursor: "not-allowed",
      pointerEvents: "none",
    },
    "@keyframes button-spin": { to: { transform: "rotate(360deg)" } },
  },

  // Native: a 44dp target through `hitSlop`, and press feedback (the state layer is web-only).
  native: { hitSlop: 6, states: { pressed: { opacity: 0.88 } } },
});
