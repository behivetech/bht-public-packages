import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, shape, spacing, type } = tokens;

/**
 * The styles of ProgressBar, written once for the web and React Native. `block build` writes
 * `progress-bar.block.css`, `progress-bar.block.web.ts` and `progress-bar.block.native.ts` from this file; never
 * edit those. The renderers import the generated modules, never this file.
 * Colors, spacing and type come from `tokens`.
 */
export const progressBar = defineBlock("BHT__ProgressBar", {
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  gap: spacing[2],
  a11y: { role: "progressbar" },
  children: {
    track: {
      width: "6rem",
      height: "0.375rem",
      flexShrink: 0,
      flexDirection: "row",
      overflow: "hidden",
      borderRadius: shape.cornerFull,
      backgroundColor: color.surfaceContainerHighest,
    },
    value: {
      flexShrink: 0,
      fontFamily: type.labelMedium.font,
      fontSize: type.labelMedium.size,
      fontWeight: "500",
      lineHeight: type.labelMedium.lineHeight,
      letterSpacing: type.labelMedium.tracking,
      color: color.onSurface,
    },
    caption: {
      flexShrink: 0,
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      color: color.onSurfaceVariant,
    },
  },
});
