// GENERATED from file-dropzone.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createWebBlock as __bhtCreateWebBlock } from "@behivetech/blocks.core";
import type { fileDropzone as __bht0_source } from "./file-dropzone.block";

export const fileDropzone: typeof __bht0_source = __bhtCreateWebBlock<
  typeof __bht0_source
>("BHT__FileDropzone", {
  structure: {
    a11y: { role: "button" },
    children: { label: {} },
    variants: { dragging: {} },
  },
});
