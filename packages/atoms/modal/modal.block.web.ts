// GENERATED from modal.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { modal as __bht0_source } from "./modal.block";

export const modal: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Modal", {
  structure: {
    children: {
      backdrop: {},
      panel: {},
      topBar: {},
      topBarTitle: {},
      heading: {},
      close: {},
      closeGlyph: {},
      icon: {},
      stage: {},
      content: {},
      contentText: {},
      footer: {},
      visuallyHiddenTitle: {},
    },
    variants: {
      fullscreen: {},
      paddingNone: {},
      paddingSm: {},
      paddingMd: {},
      paddingLg: {},
    },
  },
});
