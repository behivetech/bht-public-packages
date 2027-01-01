// GENERATED from nav-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { navItem as __bht0_source } from "./nav-item.block";

export const navItem: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__NavItem", {
  structure: {
    a11y: { role: "link" },
    children: { label: {}, icon: {} },
    variants: {
      active: {},
      primary: {},
      dense: {},
      disabled: { a11y: { disabled: true } },
    },
  },
});
