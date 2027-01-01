// GENERATED from print-document.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { printDocument as __bht0_source } from "./print-document.block";

export const printDocument: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__PrintDocument", {
  structure: {
    children: {
      title: {},
      body: {},
      cover: {},
      toc: {},
      tocHeading: {},
      sectionTitle: {},
      tocList: {},
      tocItem: {},
      tocLink: { a11y: { role: "link" } },
      section: {},
    },
    variants: {},
  },
});
