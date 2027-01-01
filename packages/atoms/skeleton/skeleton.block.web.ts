// GENERATED from skeleton.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { skeleton as __bht0_source } from "./skeleton.block";

export const skeleton: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Skeleton", {
  structure: {
    children: { lineShort: {}, line: {} },
    variants: { text: {}, heading: {}, rect: {}, circle: {} },
  },
});
