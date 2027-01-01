// GENERATED from tooltip.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { tooltip as __bht0_source } from "./tooltip.block";

export const tooltip: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Tooltip", {
  structure: {
    children: {
      content: {},
      arrow: {},
      disabledTrigger: { a11y: { role: "group" } },
    },
    variants: { sideTop: {}, sideBottom: {}, sideLeft: {}, sideRight: {} },
  },
});
