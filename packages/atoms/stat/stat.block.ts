// Converted from stat.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const stat = defineBlock("BHT__Stat", {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  children: {
    label: {
      fontFamily: type.labelMedium.font,
      fontSize: type.labelMedium.size,
      fontWeight: type.labelMedium.weight,
      lineHeight: type.labelMedium.lineHeight,
      letterSpacing: type.labelMedium.tracking,
      color: color.onSurfaceVariant,
      textTransform: "uppercase",
    },
    valueRow: { display: "flex", alignItems: "baseline", gap: spacing[1] },
    value: {
      fontFamily: type.headlineMedium.font,
      fontSize: type.headlineMedium.size,
      fontWeight: type.headlineMedium.weight,
      lineHeight: type.headlineMedium.lineHeight,
      letterSpacing: type.headlineMedium.tracking,
      color: color.onSurface,
    },
    prefix: {
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      color: color.onSurfaceVariant,
    },
    suffix: {
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      color: color.onSurfaceVariant,
    },
  },
});
