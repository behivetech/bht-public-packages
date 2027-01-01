// GENERATED from checkbox.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { checkbox as __bht0_source } from "./checkbox.block";

export const checkbox: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Checkbox", {
  structure: {
    a11y: { role: "checkbox", checked: false },
    children: { indicator: { a11y: { hidden: true } }, icon: {} },
    variants: {
      checked: { a11y: { checked: true } },
      indeterminate: { a11y: { checked: "mixed" } },
      invalid: { a11y: { invalid: true } },
      disabled: { a11y: { disabled: true } },
      invalidFilled: {},
    },
  },
});
