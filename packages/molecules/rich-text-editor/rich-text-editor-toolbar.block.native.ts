// GENERATED from rich-text-editor-toolbar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { richTextEditorToolbar as __bht0_source } from "./rich-text-editor-toolbar.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __group: { display: "flex", flexDirection: "row", rowGap: 4, columnGap: 4 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    zIndex: 1,
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 16,
    paddingTop: 4,
    paddingRight: 8,
    paddingBottom: 4,
    paddingLeft: 8,
    backgroundColor: "#f9f9f9",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    zIndex: 1,
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 16,
    paddingTop: 4,
    paddingRight: 8,
    paddingBottom: 4,
    paddingLeft: 8,
    backgroundColor: "#131313",
  },
});
export const richTextEditorToolbar: typeof __bht0_source =
  __bhtCreateNativeBlock<typeof __bht0_source>("BHT__RichTextEditorToolbar", {
    structure: { children: { group: {} } },
    sheets: {
      light: { ...__bht0_shared, ...__bht0_light },
      dark: { ...__bht0_shared, ...__bht0_dark },
    },
    plan: {
      root: [{ key: "root" }],
      children: { group: [{ key: "__group" }] },
    },
    tokens: { root: { backgroundColor: "md-sys-color-surface" } },
  });
