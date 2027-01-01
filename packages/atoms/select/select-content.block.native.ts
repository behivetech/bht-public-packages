// GENERATED from select-content.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { selectContent as __bht0_source } from "./select-content.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __layer: {
    flex: 1,
    justifyContent: "flex-end",
    paddingTop: 16,
    paddingRight: 16,
    paddingBottom: 16,
    paddingLeft: 16,
  },
  __viewport: {
    paddingTop: 4,
    paddingRight: 4,
    paddingBottom: 4,
    paddingLeft: 4,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    backgroundColor: "#eeeeee",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)",
    overflow: "hidden",
    maxHeight: "60%",
  },
  __backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#000000",
    opacity: 0.32,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    backgroundColor: "#1f1f1f",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)",
    overflow: "hidden",
    maxHeight: "60%",
  },
  __backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#000000",
    opacity: 0.32,
  },
});
export const selectContent: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__SelectContent", {
  structure: {
    children: { layer: {}, backdrop: {}, viewport: {} },
    variants: { open: { children: {} }, closed: { children: {} } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      layer: [{ key: "__layer" }],
      backdrop: [{ key: "__backdrop" }],
      viewport: [{ key: "__viewport" }],
    },
  },
  tokens: {
    root: { backgroundColor: "md-sys-color-surface-container" },
    __backdrop: { backgroundColor: "md-sys-color-scrim" },
  },
});
