// GENERATED from page.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { page as __bht0_source } from "./page.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { width: "100%", flex: 1 },
});
const __bht0_light = __bhtStyleSheet.create({
  __text: {
    color: "#1b1b1b",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __text: {
    color: "#e2e2e2",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
export const page: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Page", {
  structure: { children: { text: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: { root: [{ key: "root" }], children: { text: [{ key: "__text" }] } },
  tokens: { __text: { color: "md-sys-color-on-background" } },
});
