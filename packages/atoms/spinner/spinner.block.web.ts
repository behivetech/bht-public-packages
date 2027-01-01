// GENERATED from spinner.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { spinner as __bht0_source } from "./spinner.block";

export const spinner: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Spinner", {
  structure: {
    children: { circle: {}, indicator: {} },
    variants: { sm: {}, md: {}, lg: {} },
  },
});
