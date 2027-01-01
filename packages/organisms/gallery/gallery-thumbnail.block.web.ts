// GENERATED from gallery-thumbnail.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { galleryThumbnail as __bht0_source } from "./gallery-thumbnail.block";

export const galleryThumbnail: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__GalleryThumbnail", {
  structure: {
    vars: { span: "gallery-thumbnail-span" },
    children: {
      button: { a11y: { role: "button" } },
      media: {},
      image: {},
      unavailableLabel: {},
      unavailable: {},
    },
    variants: {
      cols_1: {},
      cols_2: {},
      cols_3: {},
      cols_4: {},
      cols_5: {},
      cols_6: {},
      cols_7: {},
      cols_8: {},
    },
  },
});
