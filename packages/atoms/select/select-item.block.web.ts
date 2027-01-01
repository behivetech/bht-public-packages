// GENERATED from select-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { selectItem as __bht0_source } from "./select-item.block";

export const selectItem: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__SelectItem", {
  structure: {
    a11y: { role: "option" },
    children: { main: {}, label: {}, indicator: {}, icon: {}, swatch: {} },
    variants: {
      highlighted: {},
      selected: { a11y: { selected: true } },
      disabled: { a11y: { disabled: true } },
    },
  },
});
