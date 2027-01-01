// GENERATED from textarea.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { textarea as __bht0_source } from "./textarea.block";

export const textarea: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Textarea", {
  structure: {
    children: {},
    variants: {
      focused: {},
      invalid: { a11y: { invalid: true } },
      disabled: { a11y: { disabled: true } },
    },
  },
});
