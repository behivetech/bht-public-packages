// GENERATED from rich-text-editor.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { richTextEditor as __bht0_source } from "./rich-text-editor.block";

export const richTextEditor: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__RichTextEditor", {
  structure: {
    children: { content: {}, itemMoved: {}, status: {} },
    variants: { invalid: { a11y: { invalid: true } } },
  },
});
