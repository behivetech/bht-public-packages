// Converted from file-dropzone.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const fileDropzone = defineBlock("BHT__FileDropzone", {
  a11y: { role: "button" },
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  minHeight: "8rem",
  padding: spacing[6],
  border: [2, "dashed", color.outline],
  borderRadius: shape.cornerMedium,
  color: color.onSurfaceVariant,
  fontFamily: type.bodyMedium.font,
  fontSize: type.bodyMedium.size,
  fontWeight: type.bodyMedium.weight,
  lineHeight: type.bodyMedium.lineHeight,
  letterSpacing: type.bodyMedium.tracking,
  native: { states: { pressed: { borderColor: color.primary } } },
  states: {
    hover: {
      borderColor: color.primary,
      pseudo: { after: { opacity: state.hoverOpacity } },
    },
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
      pseudo: { after: { opacity: state.focusOpacity } },
    },
    pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
  },
  // Native only: the prompt's text, which takes the root's text properties as a child does.
  children: { label: {} },
  variants: {
    dragging: {
      borderColor: color.primary,
      pseudo: { after: { opacity: state.draggedOpacity } },
    },
  },
  web: {
    isolation: "isolate",
    cursor: "pointer",
    transition: css`border-color ${motion.durationShort3} ${motion.easingStandard}`,
  },
  pseudo: {
    // the state layer, shown while the zone is hovered, focused, pressed or dragged over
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
});
