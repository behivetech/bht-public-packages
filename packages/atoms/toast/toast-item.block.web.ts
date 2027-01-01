// GENERATED from toast-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { toastItem as __bht0_source } from "./toast-item.block";

export const toastItem: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__ToastItem", {
  structure: {
    children: {
      title: {},
      description: {},
      action: { a11y: { role: "button" } },
      close: { a11y: { role: "button" } },
    },
    variants: {
      success: {},
      warning: {},
      error: {},
      open: {},
      closed: {},
      swiping: {},
      swiped: {},
    },
  },
});
