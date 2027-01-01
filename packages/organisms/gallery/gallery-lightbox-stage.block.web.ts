// GENERATED from gallery-lightbox-stage.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { galleryLightboxStage as __bht0_source } from "./gallery-lightbox-stage.block";

export const galleryLightboxStage: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__GalleryLightboxStage", {
  structure: {
    children: {
      track: {},
      image: {},
      placeholder: {},
      placeholderFill: {},
      bitmap: {},
      spinner: {},
      failedLabel: {},
      failed: {},
    },
    variants: {},
  },
});
