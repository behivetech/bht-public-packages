// GENERATED from progress-bar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { progressBar as __bht0_source } from "./progress-bar.block";

export const progressBar: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__ProgressBar", {
  structure: {
    a11y: { role: "progressbar" },
    children: { track: {}, value: {}, caption: {} },
    variants: {},
  },
});
