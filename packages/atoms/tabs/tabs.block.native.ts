// GENERATED from tabs.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { tabs as __bht0_source } from "./tabs.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 16,
    columnGap: 16,
    color: "#1b1b1b",
  },
  "root~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 16,
    columnGap: 16,
    color: "#e2e2e2",
  },
  "root~text": { color: "#e2e2e2" },
});
export const tabs: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Tabs", {
  structure: {},
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: { root: [{ key: "root" }], children: {} },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
  },
});
