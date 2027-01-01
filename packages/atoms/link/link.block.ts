// Converted from link.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const link = defineBlock("BHT__Link", {
  a11y: { role: "link" },
  // The same ring as the two shapes below, so a "bare" link (a whole row or card) is never left without one.
  states: {
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
    },
  },
  children: {
    external: {
      display: "inline-flex",
      alignItems: "center",
      web: { marginInlineStart: "0.25em", verticalAlign: "-0.125em" },
    },
    icon: { flexShrink: 0 },
    hint: {
      position: "absolute",
      padding: 0,
      overflow: "hidden",
      web: {
        width: "1px",
        height: "1px",
        margin: "-1px",
        clip: "rect(0, 0, 0, 0)",
        whiteSpace: "nowrap",
        border: 0,
      },
    },
  },
  variants: {
    inline: {
      color: color.primary,
      textDecorationLine: "underline",
      borderRadius: shape.cornerExtraSmall,
      states: {
        hover: { color: color.onPrimaryContainer },
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 2,
        },
      },
      web: {
        display: "inline",
        textUnderlineOffset: "0.2em",
        transition: css`color ${motion.durationShort3} ${motion.easingStandard}`,
        font: "inherit",
      },
    },
    standalone: {
      color: color.primary,
      textDecorationLine: "none",
      borderRadius: shape.cornerExtraSmall,
      alignItems: "center",
      fontFamily: type.labelLarge.font,
      fontSize: type.labelLarge.size,
      fontWeight: type.labelLarge.weight,
      lineHeight: type.labelLarge.lineHeight,
      letterSpacing: type.labelLarge.tracking,
      states: {
        hover: {
          color: color.onPrimaryContainer,
          textDecorationLine: "underline",
        },
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 2,
          textDecorationLine: "underline",
        },
      },
      web: {
        textUnderlineOffset: "0.2em",
        transition: css`color ${motion.durationShort3} ${motion.easingStandard}`,
        display: "inline-flex",
      },
      // Native: a link on its own line is a press target, so it is 44 dp tall: one line of its type (20 dp) and
      // 12 dp of padding above and below. A block's `hitSlop` is the root's alone, and React Native's `Text` has
      // no `hitSlop` prop, so the room is real. A link inside a sentence takes none: its target is the text (WCAG
      // 2.5.8's inline exception).
      native: { paddingBlock: spacing[3], minHeight: "2.75rem" },
    },
    // No rule of its own on the web: a link that is a whole row or card, styled by the component that passes
    // `className`, in the text color it inherits. Native has no color to inherit and would draw it black, so it
    // takes the on-surface color; a `style` or `styles` color replaces it.
    bare: { native: { color: color.onSurface } },
    external: {},
    // Lays the link out as an inline-block box, so a margin on it (a "back to top" link under a section) holds.
    // Listed after the two shapes so it wins over their `display`. Native has no such display: no rule there.
    inlineBlock: { web: { display: "inline-block" } },
  },
});
