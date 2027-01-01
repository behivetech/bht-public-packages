// GENERATED from dropdown-menu-content.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { dropdownMenuContent as __bht0_source } from "./dropdown-menu-content.block";

export const dropdownMenuContent: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__DropdownMenuContent", {
  structure: {
    children: {
      opener: {},
      layer: {},
      backdrop: {},
      heading: {},
      separator: {},
    },
    variants: { open: {}, closed: {}, measuring: {} },
  },
});
