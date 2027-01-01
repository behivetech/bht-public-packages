// GENERATED from drawer.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { drawer as __bht0_source } from "./drawer.block";

export const drawer: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Drawer", {
  structure: {
    children: {
      backdrop: {},
      panel: {},
      header: {},
      heading: {},
      title: {},
      close: {},
      closeGlyph: {},
      icon: {},
      body: {},
      bodyText: {},
      visuallyHiddenTitle: {},
    },
    variants: {
      placementRight: {},
      placementLeft: {},
      placementTop: {},
      placementBottom: {},
      paddingNone: {},
      paddingSm: {},
      paddingMd: {},
      paddingLg: {},
    },
  },
});
