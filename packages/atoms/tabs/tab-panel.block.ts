// Converted from tab-panel.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, type } = tokens;
export const tabPanel = defineBlock("BHT__TabPanel", {
  // A panel is named by its tab: Radix labels it on the web, and the native renderer by the tab's id.
  a11y: { role: "tabpanel" },
  children: {
    // Native only: text given straight to the panel. React Native has no inheritance, so the renderer draws it
    // in a `Text` of its own, in the on-surface color and the body type a page gives the panel on the web. It
    // writes no CSS.
    panelText: {
      native: {
        color: color.onSurface,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
  },
  // Native only: a force-mounted panel that is not selected stays mounted and takes no space (the web's `hidden` attribute).
  variants: { unselected: { native: { display: "none" } } },
  states: {
    focusVisible: {
      outlineWidth: 3,
      outlineStyle: "solid",
      outlineColor: color.primary,
      outlineOffset: 2,
    },
  },
});
