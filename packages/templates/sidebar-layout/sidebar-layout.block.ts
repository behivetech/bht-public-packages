// Converted from sidebar-layout.module.scss by `block convert`; this file is the source from here on.
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
const sidebarLayoutContentBackground = hook(
  "sidebar-layout-content-background",
  color.background,
);
const sidebarLayoutContentPadding = hook(
  "sidebar-layout-content-padding",
  spacing[8],
);
export const sidebarLayout = defineBlock("BHT__SidebarLayout", {
  children: {
    // Native only: the column the sidebar sits in, as wide as the web's default `--sidebar-layout-sidebar-width`;
    // on a phone, a full-width row under the topbar and above the content (the web places its sidebar with the grid below).
    side: {
      native: { width: "13.75rem", flexShrink: 0 },
      media: { maxSm: { width: "100%" } },
    },
    main: {
      native: { flex: 1 },
      web: { gridColumn: "2", display: "contents" },
    },
    content: {
      color: color.onBackground,
      // the `background` below sets the same color first on the web, so the contrast check sees a background
      backgroundColor: color.background,
      native: { flex: 1 },
      // `background`, not `backgroundColor`: the hook still accepts a gradient or an image, as it did. The contrast
      // check cannot read a background written in web, so it reports this one as unknown
      web: {
        gridArea: "content",
        overflowY: "auto",
        background: sidebarLayoutContentBackground,
      },
    },
    inner: {
      padding: sidebarLayoutContentPadding,
      web: { maxWidth: "var(--sidebar-layout-content-max-width, 75rem)" },
    },
    // Native only: text given straight to the layout as its content, sidebar or topbar. React Native has no
    // inheritance, so the renderer draws it in a `Text` of its own, in the content area's color and the body type
    // the document gives it on the web. It writes no CSS.
    slotText: {
      native: {
        color: color.onBackground,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
  },
  // the web's grid is a row of the sidebar and the main column
  native: { flexDirection: "row", flex: 1 },
  media: {
    // A phone: the topbar is the top row, the sidebar a full-width row under it, then the content. `flexDirection` is native's;
    // the web's grid takes the areas in `web`.
    maxSm: {
      flexDirection: "column",
      web: {
        gridTemplateColumns: "minmax(0, 1fr)",
        gridTemplateRows:
          "var(--sidebar-layout-topbar-height, 3.5rem) auto 1fr",
        gridTemplateAreas: '"topbar" "sidebar" "content"',
      },
    },
  },
  web: {
    display: "grid",
    gridTemplateColumns:
      "var(--sidebar-layout-sidebar-width, 13.75rem) minmax(0, 1fr)",
    gridTemplateRows: "var(--sidebar-layout-topbar-height, 3.5rem) 1fr",
    gridTemplateAreas: '"sidebar topbar" "sidebar content"',
    // 100vh is the tallest the viewport gets on iOS Safari (toolbars retracted), so it runs past the visible area;
    // dvh follows the toolbars.
    minHeight: "100dvh",
  },
});
