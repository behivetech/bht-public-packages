// GENERATED from qr-code.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { qrCode as __bht0_source } from "./qr-code.block";

export const qrCode: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__QrCode", {
  structure: {
    children: { plate: {}, modules: {}, error: {} },
    variants: { invalid: { a11y: { invalid: true } } },
  },
});
