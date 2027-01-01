// GENERATED from site-header.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { siteHeader as __bht0_source } from "./site-header.block";

export const siteHeader: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__SiteHeader", {
  structure: {
    children: {
      bar: {},
      brand: {},
      end: {},
      nav: {},
      actions: {},
      menu: {},
      drawerNav: {},
    },
    variants: {},
  },
});
