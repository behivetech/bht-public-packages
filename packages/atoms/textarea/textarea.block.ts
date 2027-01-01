// Converted from textarea.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const textarea = defineBlock("BHT__Textarea", {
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
  // Native: the first line sits at the top, right under the padding. Android centers a multiline input's text
  // unless it is told otherwise, and the field has no `lineHeight` on native: React Native centers text in its
  // line for a `Text` but not for an input on iOS, where a line height puts the extra room above each line, so
  // the first line would start below the padding (and a one-line input's text drops to the bottom).
  native: { textAlignVertical: "top" },
  variants: {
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
    resize: "vertical",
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
    disabled: { web: { opacity: 0.45, cursor: "not-allowed", resize: "none" } },
  },
  pseudo: { placeholder: { web: { color: color.outline } } },
});
