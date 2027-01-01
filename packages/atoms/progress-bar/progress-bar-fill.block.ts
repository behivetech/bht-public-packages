import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, shape } = tokens;

/**
 * The fill of a ProgressBar, a block of its own because its width is the one value only the renderer knows: the
 * web reads it from a custom property (`vars`), native from the `style` its root takes. A value above zero always
 * shows at least a 0.375rem sliver (the design's 6 px).
 */
export const progressBarFill = defineBlock("BHT__ProgressBarFill", {
  height: "100%",
  minWidth: "0.375rem",
  borderRadius: shape.cornerFull,
  backgroundColor: color.primary,
  vars: { width: "progress-bar-fill-width" },
  web: { width: "var(--progress-bar-fill-width)" },
});
