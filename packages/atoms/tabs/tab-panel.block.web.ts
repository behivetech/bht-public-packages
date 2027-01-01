// GENERATED from tab-panel.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { tabPanel as __bht0_source } from "./tab-panel.block";

export const tabPanel: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__TabPanel", {
  structure: {
    a11y: { role: "tabpanel" },
    children: { panelText: {} },
    variants: { unselected: {} },
  },
});
