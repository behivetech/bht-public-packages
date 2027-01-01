// GENERATED from rich-text.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { richText as __bht0_source } from "./rich-text.block";

export const richText: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__RichText", {
  structure: {
    children: {
      heading2: {},
      heading3: {},
      paragraph: {},
      paragraphQuote: {},
      paragraphDone: {},
      strong: {},
      em: {},
      link: {},
      list: {},
      item: {},
      marker: {},
      itemBody: {},
      quote: {},
      image: {},
    },
    variants: {
      ratio_1_1: {},
      ratio_4_3: {},
      ratio_16_9: {},
      ratio_3_4: {},
      ratio_2_3: {},
      ratio_9_16: {},
    },
  },
});
