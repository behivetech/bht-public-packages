// GENERATED from avatar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { avatar as __bht0_source } from "./avatar.block";

export const avatar: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__Avatar", {
  structure: {
    children: { image: {}, content: {} },
    variants: { sm: {}, md: {}, lg: {}, circle: {}, square: {} },
  },
});
