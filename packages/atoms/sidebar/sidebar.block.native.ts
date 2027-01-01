// GENERATED from sidebar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { sidebar as __bht0_source } from "./sidebar.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __text: {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    top: 0,
    backgroundColor: "#f3f3f3",
    color: "#474747",
  },
  "root~text": { color: "#474747" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    top: 0,
    backgroundColor: "#1b1b1b",
    color: "#c6c6c6",
  },
  "root~text": { color: "#c6c6c6" },
});
export const sidebar: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Sidebar", {
  structure: { children: { text: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: { text: [{ key: "root~text" }, { key: "__text" }] },
  },
  tokens: {
    root: {
      backgroundColor: "md-sys-color-surface-container-low",
      color: "md-sys-color-on-surface-variant",
    },
    "root~text": { color: "md-sys-color-on-surface-variant" },
  },
});
