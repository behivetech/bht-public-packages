// GENERATED from text-field.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { textField as __bht0_source } from "./text-field.block";

export const textField: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__TextField", {
  structure: {
    children: {
      field: {},
      icon: {},
      iconText: {},
      clear: { a11y: { role: "button" } },
      clearMark: {},
    },
    variants: {
      withIcon: {},
      clearable: {},
      focused: {},
      invalid: { a11y: { invalid: true } },
      disabled: { a11y: { disabled: true } },
    },
  },
});
