// GENERATED from image-card-media.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { imageCardMedia as __bht0_source } from "./image-card-media.block";

export const imageCardMedia: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__ImageCardMedia", {
  structure: {
    children: { image: {}, fallback: {} },
    variants: { aspect_4_5: {}, aspect_1_1: {}, aspect_3_2: {} },
  },
});
