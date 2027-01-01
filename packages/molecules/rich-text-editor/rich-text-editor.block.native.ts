// GENERATED from rich-text-editor.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { richTextEditor as __bht0_source } from "./rich-text-editor.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __content: {
    paddingTop: 16,
    paddingRight: 16,
    paddingBottom: 16,
    paddingLeft: 16,
  },
  __status: {
    position: "absolute",
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    overflow: "hidden",
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderStyle: "solid",
    borderTopColor: "#777777",
    borderRightColor: "#777777",
    borderBottomColor: "#777777",
    borderLeftColor: "#777777",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    backgroundColor: "transparent",
  },
  "--invalid": {
    borderTopColor: "#ba1a1a",
    borderRightColor: "#ba1a1a",
    borderBottomColor: "#ba1a1a",
    borderLeftColor: "#ba1a1a",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderStyle: "solid",
    borderTopColor: "#919191",
    borderRightColor: "#919191",
    borderBottomColor: "#919191",
    borderLeftColor: "#919191",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    backgroundColor: "transparent",
  },
  "--invalid": {
    borderTopColor: "#ffb4ab",
    borderRightColor: "#ffb4ab",
    borderBottomColor: "#ffb4ab",
    borderLeftColor: "#ffb4ab",
  },
});
export const richTextEditor: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__RichTextEditor", {
  structure: {
    children: { content: {}, itemMoved: {}, status: {} },
    variants: { invalid: { a11y: { invalid: true }, children: {} } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }, { key: "--invalid", when: { variant: "invalid" } }],
    children: {
      content: [{ key: "__content" }],
      itemMoved: [],
      status: [{ key: "__status" }],
    },
  },
  tokens: {
    root: {
      borderTopColor: "md-sys-color-outline",
      borderRightColor: "md-sys-color-outline",
      borderBottomColor: "md-sys-color-outline",
      borderLeftColor: "md-sys-color-outline",
    },
    "--invalid": {
      borderTopColor: "md-sys-color-error",
      borderRightColor: "md-sys-color-error",
      borderBottomColor: "md-sys-color-error",
      borderLeftColor: "md-sys-color-error",
    },
  },
});
