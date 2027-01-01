// Converted from confirm-dialog.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const confirmDialog = defineBlock("BHT__ConfirmDialog", {
  children: {
    message: {
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurfaceVariant,
      margin: [0, 0, spacing[5]],
    },
    actions: {
      display: "flex",
      justifyContent: "flex-end",
      gap: spacing[3],
      web: { "--button-label-color": color.secondary },
    },
  },
});
