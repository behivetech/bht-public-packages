// Converted from rich-text-editor.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing } = tokens;
export const richTextEditor = defineBlock("BHT__RichTextEditor", {
  border: [1, "solid", color.outline],
  borderRadius: shape.cornerExtraSmall,
  backgroundColor: "transparent",
  children: {
    content: {
      padding: spacing[4],
      states: { focus: { web: { outline: "none" } } },
      web: {
        minBlockSize: "10rem",
        // The one selector key left: `.ProseMirror-selectednode` is a class the editor engine writes onto the
        // selected node, which no block of ours renders, so it stays a listed exemption of this file.
        "& .ProseMirror-selectednode": {
          outline: css`2px solid ${color.primary}`,
          outlineOffset: "2px",
        },
      },
    },
    itemMoved: {
      media: { reducedMotion: { web: { animation: "none" } } },
      web: {
        animation: css`rich-text-editor-item-moved ${motion.durationShort4} ${motion.easingStandard}`,
      },
    },
    status: {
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
    invalid: {
      a11y: { invalid: true },
      borderColor: color.error,
      states: {
        focusWithin: {
          web: {
            borderColor: color.error,
            boxShadow: css`inset 0 0 0 1px ${color.error}`,
          },
        },
      },
    },
  },
  states: {
    focusWithin: {
      web: {
        borderColor: color.primary,
        boxShadow: css`inset 0 0 0 1px ${color.primary}`,
      },
    },
  },
  web: {
    display: "block",
    "@keyframes rich-text-editor-item-moved": {
      from: { opacity: 0.4, transform: "translateY(-0.5rem)" },
      to: { opacity: 1, transform: "translateY(0)" },
    },
  },
});
