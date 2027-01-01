// GENERATED from dropdown-menu-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { dropdownMenuItem as __bht0_source } from "./dropdown-menu-item.block";

export const dropdownMenuItem: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__DropdownMenuItem", {
  structure: {
    a11y: { role: "menuitem" },
    children: { icon: {}, label: {}, check: {} },
    variants: {
      highlighted: {},
      checked: { a11y: { checked: true } },
      disabled: { a11y: { disabled: true } },
    },
  },
});
