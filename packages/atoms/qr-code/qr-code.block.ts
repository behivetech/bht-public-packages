// Converted from qr-code.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color } = tokens;
export const qrCode = defineBlock("BHT__QrCode", {
  flexShrink: 0,
  maxWidth: "100%",
  // `plate` and `modules` carry no styles (their fill is an SVG attribute); they stay as classes consumers can reach.
  children: {
    plate: {},
    modules: {},
    error: {
      web: {
        fill: "none",
        stroke: color.error,
        strokeWidth: "1px",
        strokeDasharray: "4 4",
        vectorEffect: "non-scaling-stroke",
      },
      // Native draws the outline from this color: it is read as the dashed rect's `stroke`, the rest are svg props there.
      native: { color: color.error },
    },
  },
  variants: { invalid: { a11y: { invalid: true } } },
  // The code's size is its width and height (attributes on the web, props on native), so a block `height` would fight them.
  web: { display: "block", forcedColorAdjust: "none", height: "auto" },
});
