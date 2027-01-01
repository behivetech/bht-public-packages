// Converted from empty-state.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const emptyState = defineBlock("BHT__EmptyState", {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: spacing[4],
  textAlign: "center",
  color: color.onSurfaceVariant,
  fontFamily: type.bodyMedium.font,
  fontSize: type.bodyMedium.size,
  fontWeight: type.bodyMedium.weight,
  lineHeight: type.bodyMedium.lineHeight,
  letterSpacing: type.bodyMedium.tracking,
  children: {
    icon: {
      fontSize: "2.5rem",
      opacity: 0.4,
      web: { lineHeight: "1" },
      // Native: an icon given as text ("!", an emoji) is drawn in a Text, which takes the root's line height, half
      // the glyph's size, and cuts the glyph off: the line is as tall as the glyph, as it is on the web
      native: { lineHeight: "2.5rem" },
    },
    description: { margin: 0 },
    action: { display: "inline-flex" },
  },
});
