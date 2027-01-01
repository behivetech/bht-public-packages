// GENERATED from form-field.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { formField as __bht0_source } from "./form-field.block";

export const formField: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__FormField", {
  structure: {
    children: { label: {}, labelRow: {}, required: {}, hint: {}, error: {} },
    variants: { error: {} },
  },
});
