import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, spacing, type } = tokens;

/**
 * The styles of Pagination, written once for the web and React Native. `block build` writes
 * `pagination.block.css`, `pagination.block.web.ts` and `pagination.block.native.ts` from this file; never edit
 * those. The renderers import the generated modules, never this file.
 * Colors, spacing and type come from `tokens`. The compact layout (the short "Rows" label, the position pushed
 * to the right) is the `compact` variant, and the web turns it on by itself below the `sm` breakpoint.
 */
export const pagination = defineBlock("BHT__Pagination", {
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  gap: spacing[6],
  color: color.onSurface,
  media: { maxSm: { gap: spacing[2] } },
  children: {
    rowsPerPage: {
      flexShrink: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[2],
    },
    labelFull: {
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurfaceVariant,
      media: { maxSm: { display: "none" } },
    },
    labelShort: {
      display: "none",
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurfaceVariant,
      media: { maxSm: { display: "flex" } },
    },
    pageSize: { width: "5rem" },
    position: {
      flexShrink: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[2],
      media: { maxSm: { flexGrow: 1, justifyContent: "flex-end" } },
    },
    range: {
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurface,
    },
    // The position as a screen reader says it, kept off the screen and out of the way of the layout. Web only:
    // native gives the visible position an accessibility label instead.
    spoken: {
      position: "absolute",
      overflow: "hidden",
      web: {
        width: "0.0625rem",
        height: "0.0625rem",
        margin: "-0.0625rem",
        clip: "rect(0, 0, 0, 0)",
        whiteSpace: "nowrap",
      },
    },
    steps: {
      flexShrink: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[1],
    },
  },
  variants: {
    compact: {
      gap: spacing[2],
      children: {
        labelFull: { display: "none" },
        labelShort: { display: "flex" },
        position: { flexGrow: 1, justifyContent: "flex-end" },
      },
    },
  },
});
