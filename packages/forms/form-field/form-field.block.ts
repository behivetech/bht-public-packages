// Converted from form-field.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, spacing, type } = tokens;
export const formField = defineBlock("BHT__FormField", {
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  children: {
    label: {
      flexShrink: 1,
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      color: color.onSurfaceVariant,
      display: "flex",
      alignItems: "center",
      gap: spacing[1],
      web: {
        transition: css`color ${motion.durationShort3} ${motion.easingStandard}`,
      },
    },
    // React Native only: the label and its required marker side by side, the marker a sibling so it can be hidden
    // alone. Its styles are in `native`, so the web CSS carries no rule for a class no web element uses.
    labelRow: {
      native: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
    },
    required: { color: color.error },
    hint: {
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      color: color.onSurfaceVariant,
    },
    error: {
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      color: color.error,
    },
  },
  variants: { error: { children: { label: { color: color.error } } } },
  states: {
    focusWithin: {
      unless: { variants: ["error"] },
      children: { label: { color: color.primary } },
    },
  },
});
