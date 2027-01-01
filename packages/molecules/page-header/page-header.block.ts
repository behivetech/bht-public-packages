// Converted from page-header.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const pageHeader = defineBlock("BHT__PageHeader", {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  marginBlockEnd: spacing[6],
  color: color.onSurface,
  children: {
    back: { display: "flex" },
    row: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: [spacing[3], spacing[4]],
    },
    text: {
      minWidth: 0,
      native: { flexShrink: 1 },
      web: { flex: "1 1 16rem" },
    },
    title: {
      margin: 0,
      fontFamily: type.headlineSmall.font,
      fontSize: type.headlineSmall.size,
      fontWeight: type.headlineSmall.weight,
      lineHeight: type.headlineSmall.lineHeight,
      letterSpacing: type.headlineSmall.tracking,
      web: { overflowWrap: "anywhere" },
    },
    description: {
      margin: [spacing[1], 0, 0],
      color: color.onSurfaceVariant,
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      lineHeight: type.bodyMedium.lineHeight,
    },
    actions: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: spacing[2],
    },
  },
});
