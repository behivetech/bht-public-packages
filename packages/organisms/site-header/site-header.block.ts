// Converted from site-header.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing } = tokens;
export const siteHeader = defineBlock("BHT__SiteHeader", {
  backgroundColor: color.surface,
  color: color.onSurface,
  borderBottom: [1, "solid", color.outlineVariant],
  children: {
    bar: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing[4],
      minHeight: "4rem",
      padding: [spacing[2], spacing[4]],
      web: {
        "@container site-header lg": {
          paddingInline: spacing[8],
        },
      },
    },
    brand: {
      display: "flex",
      alignItems: "center",
      minWidth: 0,
      // Native: a flex item does not shrink unless told to, so a long brand pushed the menu button past the bar's
      // padding. It gives way to the end of the bar, and a brand given as text is cut with an ellipsis there.
      native: { flexShrink: 1 },
    },
    end: {
      display: "flex",
      alignItems: "center",
      gap: spacing[2],
      web: { "@container site-header lg": { gap: spacing[6] } },
    },
    nav: {
      display: "none",
      // the native renderer draws the links inline only while the window is wide, so it shows them
      native: { display: "flex", alignItems: "center", gap: spacing[1] },
      web: {
        "@container site-header lg": {
          display: "flex",
          alignItems: "center",
          gap: spacing[1],
        },
      },
    },
    actions: { display: "flex", alignItems: "center" },
    menu: {
      display: "flex",
      web: { "@container site-header lg": { display: "none" } },
    },
    drawerNav: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[2],
      // On touch each NavItem's hit area is 48 px: a 12 px gap between the 36 px links keeps them apart (px, because the area is).
      web: { "@media (pointer: coarse)": { gap: "12px" } },
    },
  },
  web: { container: "site-header/inline-size" },
});
