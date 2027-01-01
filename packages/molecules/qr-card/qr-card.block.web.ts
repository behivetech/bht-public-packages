// GENERATED from qr-card.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { qrCard as __bht0_source } from "./qr-card.block";

export const qrCard: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__QrCard", {
  structure: {
    children: {
      content: {},
      top: {},
      title: {},
      description: {},
      code: {},
      qr: {},
      url: {},
      footer: {},
    },
    variants: { compact: {} },
  },
});
