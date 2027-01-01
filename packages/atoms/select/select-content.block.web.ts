// GENERATED from select-content.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { selectContent as __bht0_source } from "./select-content.block";

export const selectContent: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__SelectContent", {
  structure: {
    children: { layer: {}, backdrop: {}, viewport: {} },
    variants: { open: {}, closed: {} },
  },
});
