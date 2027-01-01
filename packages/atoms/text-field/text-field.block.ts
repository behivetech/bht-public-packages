// Converted from text-field.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const textField = defineBlock("BHT__TextField", {
  width: "100%",
  padding: [spacing[2], spacing[3]],
  fontFamily: type.bodyLarge.font,
  fontSize: type.bodyLarge.size,
  fontWeight: type.bodyLarge.weight,
  letterSpacing: type.bodyLarge.tracking,
  color: color.onSurface,
  backgroundColor: "transparent",
  border: [1, "solid", color.outline],
  borderRadius: shape.cornerExtraSmall,
  minHeight: "2.5rem",
  children: {
    // Present only with `icon` or `allowClear`: the wrapper that holds the field and its icon and clear button.
    // The field keeps its own border and focus ring, and the two controls sit inside it.
    field: {
      display: "flex",
      alignItems: "center",
      width: "100%",
      web: { position: "relative" },
      native: { position: "relative" },
    },
    icon: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: color.onSurfaceVariant,
      web: {
        position: "absolute",
        insetInlineStart: spacing[3],
        pointerEvents: "none",
      },
      native: {
        position: "absolute",
        left: spacing[3],
        top: 0,
        bottom: 0,
      },
    },
    // Native only: an `icon` given as text (an emoji), which React Native renders only inside a `Text`.
    iconText: { native: { color: color.onSurfaceVariant } },
    clear: {
      a11y: { role: "button" },
      web: { position: "absolute", insetInlineEnd: spacing[1] },
      native: {
        position: "absolute",
        right: spacing[1],
        top: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
        minWidth: "2.75rem",
        minHeight: "2.75rem",
        states: { pressed: { opacity: 0.6 }, focusVisible: { opacity: 0.6 } },
      },
    },
    // The mark of the native clear control, which has no Button or icon; the web renders neither, so it writes no CSS.
    clearMark: {
      native: { color: color.onSurfaceVariant, fontSize: "1.125rem" },
    },
  },
  // Native: a 44 dp target. The field has no `lineHeight` on native: a one-line iOS input with one drops its
  // text to the bottom of the line while it is edited, so the equal top and bottom padding and the minimum
  // height center the text instead.
  native: { minHeight: "2.75rem" },
  variants: {
    // Room inside the field for the icon and for the clear button (set by `icon` and `allowClear`).
    withIcon: {
      web: { paddingInlineStart: spacing[10] },
      native: { paddingLeft: spacing[10] },
    },
    clearable: {
      web: { paddingInlineEnd: spacing[10] },
      native: { paddingRight: spacing[12] },
    },
    // Native only: the web's `:focus` look, the primary border with an outline drawn just inside it where the
    // web has a 1 px inset shadow. The renderer turns it on while the input has focus. It is a variant and not
    // a `states` entry because a state asks the block for a role, and a text input's (`textbox`) needs a label a
    // block cannot give: the element carries the role on both platforms.
    focused: {
      native: {
        borderColor: color.primary,
        outlineWidth: 1,
        outlineStyle: "solid",
        outlineColor: color.primary,
        outlineOffset: -2,
      },
    },
    invalid: {
      a11y: { invalid: true },
      borderColor: color.error,
      // an invalid field keeps the error color while it has focus (written after `focused`, so it wins)
      native: { outlineColor: color.error },
      web: {
        caretColor: color.error,
      },
      states: {
        hover: {
          unless: { states: ["disabled", "focus"] },
          web: { borderColor: color.onErrorContainer },
        },
        focus: {
          web: {
            borderColor: color.error,
            boxShadow: css`inset 0 0 0 1px ${color.error}`,
          },
        },
      },
    },
    // Native only: a field that cannot be edited is dimmed and announced as disabled (the web's `:disabled`).
    disabled: { a11y: { disabled: true }, native: { opacity: 0.45 } },
  },
  web: {
    // Web only: see the `native` note above.
    lineHeight: type.bodyLarge.lineHeight,
    caretColor: color.primary,
    transition: css`border-color ${motion.durationShort3} ${motion.easingStandard}, box-shadow ${motion.durationShort3} ${motion.easingStandard}`,
    outline: "none",
  },
  states: {
    hover: {
      unless: { states: ["disabled", "focus"] },
      web: { borderColor: color.onSurface },
    },
    focus: {
      web: {
        borderColor: color.primary,
        boxShadow: css`inset 0 0 0 1px ${color.primary}`,
      },
    },
    disabled: { web: { opacity: 0.45, cursor: "not-allowed" } },
  },
  pseudo: { placeholder: { web: { color: color.outline } } },
});
