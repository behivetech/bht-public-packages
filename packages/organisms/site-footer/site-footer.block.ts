// Converted from site-footer.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const siteFooter = defineBlock("BHT__SiteFooter", {
  display: "flex",
  flexDirection: "column",
  gap: spacing[6],
  padding: [spacing[6], spacing[4]],
  backgroundColor: color.surfaceContainer,
  color: color.onSurfaceVariant,
  children: {
    // no rule of its own: the class stays so a consumer can style it
    brand: {},
    content: {},
    body: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[4],
      media: {
        md: {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: [spacing[6], spacing[8]],
        },
      },
    },
    lead: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[3],
      media: { md: { maxWidth: "20rem", web: { flex: "1 1 14rem" } } },
    },
    group: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[1],
      minWidth: 0,
      media: { md: { web: { flex: "1 1 10rem" } } },
    },
    heading: {
      margin: 0,
      // A group's title is a small capital label, so it does not read as one of the links under it.
      color: color.onSurfaceVariant,
      fontFamily: type.labelSmall.font,
      fontSize: type.labelSmall.size,
      fontWeight: type.labelSmall.weight,
      lineHeight: type.labelSmall.lineHeight,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
    },
    links: {
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      gap: [0, spacing[1]],
      padding: 0,
      media: { md: { flexDirection: "column", alignItems: "flex-start" } },
      // The list takes back the NavItem's inline padding (`spacing[3]`), so the text of a link lines up under the
      // heading while its pressed look and its target keep their room.
      web: { margin: css`0 calc(-1 * ${spacing[3]})`, listStyle: "none" },
      native: { marginInline: "-0.75rem" },
    },
    item: {
      display: "flex",
      alignItems: "center",
      minWidth: 0,
      // A 44 dp row, where a link's target is its box on native and, on the web below `md`, the room a wrapped link
      // has; from `md` the links stack closer together and the row is the link's own height. On a touch screen a
      // `dense` NavItem is 48 px high itself, so its row is, whatever this says.
      minHeight: "2.75rem",
      media: { md: { web: { minHeight: 0 } } },
    },
    legal: {
      paddingTop: spacing[4],
      borderTop: [1, "solid", color.outlineVariant],
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      fontWeight: type.bodySmall.weight,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
    },
  },
  media: { md: { paddingInline: spacing[8] } },
});
