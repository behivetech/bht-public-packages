// GENERATED from link.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { link as __bht0_source } from "./link.block";

export const link: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Link", {
  structure: {
    a11y: { role: "link" },
    children: { external: {}, icon: {}, hint: {} },
    variants: {
      inline: {},
      standalone: {},
      bare: {},
      external: {},
      inlineBlock: {},
    },
  },
});
