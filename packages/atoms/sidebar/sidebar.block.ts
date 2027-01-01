// Converted from sidebar.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, type } = tokens;
export const sidebar = defineBlock("BHT__Sidebar", {
  display: "flex",
  flexDirection: "column",
  top: 0,
  backgroundColor: color.surfaceContainerLow,
  color: color.onSurfaceVariant,
  children: {
    // Native only: text given straight to the sidebar. React Native has no inheritance, so the renderer draws it
    // in a `Text` of its own, which takes the sidebar's color (the root's text twin) and the body type the
    // document gives it on the web. It writes no CSS.
    text: {
      native: {
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
  },
  web: {
    position: "sticky",
    height: "100dvh",
    overflowY: "auto",
  },
  // a phone: a row as tall as its content, which SidebarLayout stacks above the page, not a column of the screen
  media: { maxSm: { web: { position: "static", height: "auto" } } },
});
