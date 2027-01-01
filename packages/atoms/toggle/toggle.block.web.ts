// GENERATED from toggle.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { toggle as __bht0_source } from "./toggle.block";

export const toggle: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Toggle", {
  structure: {
    a11y: { role: "switch" },
    children: { thumb: {} },
    variants: {
      checked: { a11y: { checked: true } },
      disabled: { a11y: { disabled: true } },
      invalid: { a11y: { invalid: true } },
      invalidChecked: {},
    },
  },
});
