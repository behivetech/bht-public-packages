// Converted from page.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, type } = tokens;
export const page = defineBlock("BHT__Page", {
  width: "100%",
  children: {
    // Native only: text given straight to the page. React Native has no inheritance, so the renderer draws it in
    // a `Text` of its own, in the on-background color and the body type the document gives a page on the web.
    // It writes no CSS.
    text: {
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
  // fills the screen the app gives it, where the web fills the viewport
  native: { flex: 1 },
  // 100vh is the tallest the viewport gets on iOS Safari (toolbars retracted), so it runs past the visible area;
  // dvh follows the toolbars.
  web: { minHeight: "100dvh" },
});
