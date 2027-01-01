// Converted from tabs.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing } = tokens;
export const tabs = defineBlock("BHT__Tabs", {
  display: "flex",
  flexDirection: "column",
  gap: spacing[4],
  color: color.onSurface,
});
