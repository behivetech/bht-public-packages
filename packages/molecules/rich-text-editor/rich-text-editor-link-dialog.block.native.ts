// GENERATED from rich-text-editor-link-dialog.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { richTextEditorLinkDialog as __bht0_source } from "./rich-text-editor-link-dialog.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __form: {
    display: "flex",
    flexDirection: "column",
    rowGap: 16,
    columnGap: 16,
  },
  __actions: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 8,
  },
  __mainActions: {
    display: "flex",
    flexDirection: "row",
    rowGap: 8,
    columnGap: 8,
    marginStart: "auto",
  },
});
export const richTextEditorLinkDialog: typeof __bht0_source =
  __bhtCreateNativeBlock<typeof __bht0_source>(
    "BHT__RichTextEditorLinkDialog",
    {
      structure: { children: { form: {}, actions: {}, mainActions: {} } },
      sheets: { light: __bht0_shared, dark: __bht0_shared },
      plan: {
        root: [],
        children: {
          form: [{ key: "__form" }],
          actions: [{ key: "__actions" }],
          mainActions: [{ key: "__mainActions" }],
        },
      },
    },
  );
