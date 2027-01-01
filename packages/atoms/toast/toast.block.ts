// Converted from toast.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { spacing } = tokens;
export const toast = defineBlock("BHT__Toast", {
  children: {
    viewport: {
      bottom: spacing[4],
      right: spacing[4],
      display: "flex",
      flexDirection: "column",
      gap: spacing[2],
      margin: 0,
      padding: 0,
      web: {
        position: "fixed",
        width: "min(22.5rem, 100vw - 2rem)",
        zIndex: "var(--z-toast, 500)",
        listStyle: "none",
        outline: "none",
      },
      // Native has no fixed layer: the viewport sits at the bottom of the screen that holds `Toast`.
      native: { position: "absolute", left: spacing[4] },
    },
  },
});
