// GENERATED from notice.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { notice as __bht0_source } from "./notice.block";

export const notice: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Notice", {
  structure: {
    children: {
      icon: {},
      body: {},
      title: {},
      message: {},
      dismiss: { a11y: { role: "button" } },
      dismissMark: {},
    },
    variants: { toneInfo: {}, toneSuccess: {}, toneWarning: {}, toneError: {} },
  },
});
