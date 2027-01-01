// GENERATED from pagination.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { pagination as __bht0_source } from "./pagination.block";

export const pagination: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Pagination", {
  structure: {
    children: {
      rowsPerPage: {},
      labelFull: {},
      labelShort: {},
      pageSize: {},
      position: {},
      range: {},
      spoken: {},
      steps: {},
    },
    variants: { compact: {} },
  },
});
