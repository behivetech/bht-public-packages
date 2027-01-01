// Converted from table.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, spacing, state, type } = tokens;
export const table = defineBlock("BHT__Table", {
  width: "100%",
  children: {
    // On native the head and each body row are flex rows (`tr` is a table row on the web, so it takes no layout).
    row: { native: { flexDirection: "row" } },
    // The rows of the body: the same flex row on native, and the two rules that depend on the row: the hover layer
    // over its cells, and no border under the cells of the last row.
    bodyRow: {
      native: { flexDirection: "row" },
      states: {
        hover: {
          children: {
            cell: { pseudo: { after: { opacity: state.hoverOpacity } } },
          },
        },
      },
      nth: { last: { children: { cell: { web: { borderBottom: "none" } } } } },
    },
    // The cells carry their own look (a class each, which a column's `className` joins). Native shares an equal
    // column width through `flexBasis: 0`; the web's table layout sizes the columns itself.
    headerCell: {
      textAlign: "left",
      padding: [spacing[2], spacing[4]],
      fontFamily: type.titleSmall.font,
      fontSize: type.titleSmall.size,
      fontWeight: type.titleSmall.weight,
      lineHeight: type.titleSmall.lineHeight,
      letterSpacing: type.titleSmall.tracking,
      color: color.onSurfaceVariant,
      backgroundColor: color.surfaceContainer,
      borderBottom: [1, "solid", color.outlineVariant],
      native: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
    },
    cell: {
      position: "relative",
      padding: [spacing[3], spacing[4]],
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      fontWeight: type.bodyMedium.weight,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurface,
      borderBottom: [1, "solid", color.outlineVariant],
      native: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
      pseudo: {
        after: {
          inset: 0,
          opacity: 0,
          web: {
            content: '""',
            position: "absolute",
            background: "currentColor",
            pointerEvents: "none",
            transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
          },
        },
      },
    },
  },
  web: {
    borderCollapse: "collapse",
  },
});
