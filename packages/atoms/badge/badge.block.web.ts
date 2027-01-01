// GENERATED from badge.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { badge as __bht0_source } from "./badge.block";

export const badge: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Badge", {
  structure: {
    children: {},
    variants: {
      sm: {},
      md: {},
      default: {},
      primary: {},
      success: {},
      warning: {},
      error: {},
      info: {},
    },
  },
});
