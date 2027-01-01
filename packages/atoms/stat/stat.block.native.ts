// GENERATED from stat.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { stat as __bht0_source } from "./stat.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { display: "flex", flexDirection: "column", rowGap: 8, columnGap: 8 },
  __valueRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "baseline",
    rowGap: 4,
    columnGap: 4,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __label: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.5004,
    color: "#474747",
    textTransform: "uppercase",
  },
  __value: {
    fontFamily: "Inter",
    fontSize: 28,
    fontWeight: "400",
    lineHeight: 36,
    letterSpacing: 0,
    color: "#1b1b1b",
  },
  __prefix: {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#474747",
  },
  __suffix: {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#474747",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __label: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.5004,
    color: "#c6c6c6",
    textTransform: "uppercase",
  },
  __value: {
    fontFamily: "Inter",
    fontSize: 28,
    fontWeight: "400",
    lineHeight: 36,
    letterSpacing: 0,
    color: "#e2e2e2",
  },
  __prefix: {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#c6c6c6",
  },
  __suffix: {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#c6c6c6",
  },
});
export const stat: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Stat", {
  structure: {
    children: { label: {}, valueRow: {}, value: {}, prefix: {}, suffix: {} },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      label: [{ key: "__label" }],
      valueRow: [{ key: "__valueRow" }],
      value: [{ key: "__value" }],
      prefix: [{ key: "__prefix" }],
      suffix: [{ key: "__suffix" }],
    },
  },
  tokens: {
    __label: { color: "md-sys-color-on-surface-variant" },
    __value: { color: "md-sys-color-on-surface" },
    __prefix: { color: "md-sys-color-on-surface-variant" },
    __suffix: { color: "md-sys-color-on-surface-variant" },
  },
});
