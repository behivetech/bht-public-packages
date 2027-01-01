// Converted from tab-list.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color } = tokens;
export const tabList = defineBlock("BHT__TabList", {
  display: "flex",
  borderBottom: [1, "solid", color.outlineVariant],
  // Native only: the list scrolls sideways when its tabs are wider than the screen, and `row` is the scroll's
  // content, which is at least as wide as the list so a few tabs still share the whole row.
  children: { row: { native: { flexGrow: 1 } } },
  // a scroll view grows to fill a column; the list is as tall as its tabs
  native: { flexGrow: 0 },
});
