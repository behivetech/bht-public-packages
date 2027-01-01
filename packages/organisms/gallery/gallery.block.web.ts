// GENERATED from gallery.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { gallery as __bht0_source } from "./gallery.block";

export const gallery: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Gallery", {
  structure: {
    children: {
      list: {
        vars: {
          xs: "gallery-cols-xs",
          md: "gallery-cols-md",
          lg: "gallery-cols-lg",
        },
      },
    },
    variants: {},
  },
});
