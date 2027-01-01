// GENERATED from page-state.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { pageState as __bht0_source } from "./page-state.block";

export const pageState: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__PageState", {
  structure: {
    children: {
      icon: {},
      title: { a11y: { role: "heading" } },
      description: {},
      reference: {},
      actions: {},
      loading: {},
      spinner: {},
      loadingText: {},
    },
    variants: {
      variantError: {},
      variantNoAccess: {},
      variantNotFound: {},
      variantEmpty: {},
      variantLoading: {},
    },
  },
});
