// GENERATED from tab.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { tab as __bht0_source } from "./tab.block";

export const tab: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Tab", {
  structure: {
    a11y: { role: "tab" },
    children: { label: {} },
    variants: {
      selected: { a11y: { selected: true } },
      disabled: { a11y: { disabled: true } },
    },
  },
});
