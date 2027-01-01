// GENERATED from card.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { card as __bht0_source } from "./card.block";

export const card: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Card", {
  structure: {
    children: {
      header: {},
      heading: {},
      icon: {},
      title: {},
      action: {},
      bodyPadding: {},
      bodyText: {},
    },
    variants: {
      interactive: { children: { bodyPadding: { a11y: { role: "button" } } } },
      toggledOn: {},
      headerPressable: {},
      scrollableBody: {},
      paddingSm: {},
      paddingMd: {},
      paddingLg: {},
      paddingNone: {},
    },
  },
});
