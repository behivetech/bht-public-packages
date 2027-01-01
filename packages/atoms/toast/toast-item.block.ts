// Converted from toast-item.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, motion, shape, spacing, state, type } = tokens;
const colorInfoInverse = hook("color-info-inverse", color.info);
const colorErrorInverse = hook("color-error-inverse", color.errorContainer);
export const toastItem = defineBlock("BHT__ToastItem", {
  gap: [spacing[1], spacing[3]],
  padding: [spacing[3], spacing[4]],
  backgroundColor: color.inverseSurface,
  color: color.inverseOnSurface,
  border: [1, "solid", "transparent"],
  borderRadius: shape.cornerExtraSmall,
  boxShadow: elevation.level3,
  children: {
    title: {
      fontFamily: type.labelLarge.font,
      fontSize: type.labelLarge.size,
      fontWeight: type.labelLarge.weight,
      lineHeight: type.labelLarge.lineHeight,
      letterSpacing: type.labelLarge.tracking,
      web: { gridColumn: "1" },
    },
    description: {
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      web: { gridColumn: "1" },
    },
    action: {
      a11y: { role: "button" },
      position: "relative",
      backgroundColor: "transparent",
      marginTop: spacing[1],
      // A 44 dp target, level with the text's start edge.
      native: {
        alignSelf: "flex-start",
        minHeight: 44,
        textAlignVertical: "center",
      },
      padding: [spacing[1], spacing[3]],
      border: [1, "solid", "transparent"],
      borderRadius: shape.cornerFull,
      color: color.inversePrimary,
      fontFamily: type.labelLarge.font,
      fontSize: type.labelLarge.size,
      fontWeight: type.labelLarge.weight,
      letterSpacing: type.labelLarge.tracking,
      states: {
        hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.inversePrimary,
          outlineOffset: -1,
          pseudo: { after: { opacity: state.focusOpacity } },
        },
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
      pseudo: {
        // the hit area: exactly the action's own box with a mouse, so it never reaches a neighbor; 48 px square on a
        // touch screen (`pointer: coarse`)
        before: {
          width: "100%",
          height: "100%",
          web: {
            // the WCAG 2.2 floor (2.5.8); the control's own box is already larger, so a mouse sees no change
            minWidth: "1.5rem",
            minHeight: "1.5rem",
            content: '""',
            position: "absolute",
            top: "50%",
            left: "50%",
            translate: "-50% -50%",
          },
        },
        // the state layer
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
      web: {
        "@media (pointer: coarse)": {
          pseudo: { before: { web: { minWidth: "48px", minHeight: "48px" } } },
        },
        isolation: "isolate",
        cursor: "pointer",
        gridColumn: "1",
        justifySelf: "start",
        marginInlineStart: css`calc(-1 * ${spacing[3]})`,
        lineHeight: "1",
      },
    },
    close: {
      a11y: { role: "button" },
      position: "relative",
      backgroundColor: "transparent",
      borderRadius: shape.cornerFull,
      color: color.inverseOnSurface,
      fontSize: "1.125rem",
      padding: 0,
      // the control's own box is the WCAG 2.2 floor (2.5.8), so its click area never reaches a neighbor
      minWidth: "1.5rem",
      minHeight: "1.5rem",
      // A 44 dp target in the corner (the web grid puts it beside the text).
      native: {
        position: "absolute",
        top: 0,
        right: 0,
        minWidth: 44,
        minHeight: 44,
        textAlign: "center",
        textAlignVertical: "center",
      },
      states: {
        hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.inversePrimary,
          outlineOffset: 2,
          pseudo: { after: { opacity: state.focusOpacity } },
        },
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
      pseudo: {
        // the hit area: exactly the action's own box with a mouse, so it never reaches a neighbor; 48 px square on a
        // touch screen (`pointer: coarse`)
        before: {
          width: "100%",
          height: "100%",
          web: {
            content: '""',
            position: "absolute",
            top: "50%",
            left: "50%",
            translate: "-50% -50%",
          },
        },
        // the state layer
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
      web: {
        "@media (pointer: coarse)": {
          pseudo: { before: { web: { minWidth: "48px", minHeight: "48px" } } },
        },
        isolation: "isolate",
        cursor: "pointer",
        gridColumn: "2",
        gridRow: "1/3",
        border: "none",
        lineHeight: "1",
      },
    },
  },
  variants: {
    success: {
      web: {
        borderInlineStartColor:
          "var(--color-success-inverse, var(--color-success))",
      },
      native: { borderLeftColor: color.successText },
    },
    warning: {
      web: {
        borderInlineStartColor:
          "var(--color-warning-inverse, var(--color-warning))",
      },
      native: { borderLeftColor: color.warningText },
    },
    error: {
      web: { borderInlineStartColor: colorErrorInverse },
      native: { borderLeftColor: color.errorContainer },
    },
    open: {
      web: {
        animation: css`toast-in ${motion.durationShort3} ${motion.easingStandardDecelerate}`,
      },
    },
    closed: {
      web: {
        animation: css`toast-out ${motion.durationShort3} ${motion.easingStandardAccelerate}`,
      },
    },
    swiping: {
      web: { transform: "translateX(var(--radix-toast-swipe-move-x))" },
    },
    swiped: {
      web: {
        animation: css`toast-swipe-out ${motion.durationShort3} ${motion.easingStandardAccelerate}`,
      },
    },
  },
  // Native: the title, the description and the action stack, with the stripe on the leading edge and room for
  // the close control on the trailing one (the web lays them out on a grid).
  native: {
    flexDirection: "column",
    borderLeft: [6, "solid", color.inversePrimary],
    paddingRight: "3rem",
  },
  web: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    alignItems: "start",
    borderInlineStart: css`6px solid ${colorInfoInverse}`,
    "@keyframes toast-in": {
      from: { opacity: 0, transform: "translateY(0.5rem)" },
      to: { opacity: 1, transform: "translateY(0)" },
    },
    "@keyframes toast-out": { from: { opacity: 1 }, to: { opacity: 0 } },
    "@keyframes toast-swipe-out": {
      from: { transform: "translateX(var(--radix-toast-swipe-end-x))" },
      to: { transform: "translateX(100%)" },
    },
  },
});
