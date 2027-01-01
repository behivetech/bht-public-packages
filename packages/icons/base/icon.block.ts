// Converted from icon.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color } = tokens;
export const icon = defineBlock("BHT__Icon", {
  flexShrink: 0,
  variants: {
    sm: { width: "1rem", height: "1rem" },
    md: { width: "1.25rem", height: "1.25rem" },
    lg: { width: "1.5rem", height: "1.5rem" },
    xl: { width: "2.5rem", height: "2.5rem" },
  },
  web: { display: "inline-block" },
  // Native has no text color to inherit, so the icon takes the on-surface color and a `color` prop replaces it; the web icon keeps `currentColor`.
  native: { color: color.onSurface },
});
