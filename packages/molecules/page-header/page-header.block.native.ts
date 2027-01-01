// GENERATED from page-header.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { pageHeader as __bht0_source } from "./page-header.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __back: { display: "flex", flexDirection: "row" },
  __row: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    rowGap: 12,
    columnGap: 16,
  },
  __text: { minWidth: 0, flexShrink: 1 },
  __title: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 24,
    fontWeight: "400",
    lineHeight: 32,
    letterSpacing: 0,
  },
  __actions: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 8,
    columnGap: 8,
    marginBottom: 24,
    color: "#1b1b1b",
  },
  "root~text": { color: "#1b1b1b" },
  __description: {
    marginTop: 4,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 20,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 8,
    columnGap: 8,
    marginBottom: 24,
    color: "#e2e2e2",
  },
  "root~text": { color: "#e2e2e2" },
  __description: {
    marginTop: 4,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 20,
  },
});
export const pageHeader: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__PageHeader", {
  structure: {
    children: {
      back: {},
      row: {},
      text: {},
      title: {},
      description: {},
      actions: {},
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      back: [{ key: "root~text" }, { key: "__back" }],
      row: [{ key: "root~text" }, { key: "__row" }],
      text: [{ key: "root~text" }, { key: "__text" }],
      title: [{ key: "root~text" }, { key: "__title" }],
      description: [{ key: "root~text" }, { key: "__description" }],
      actions: [{ key: "root~text" }, { key: "__actions" }],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
    __description: { color: "md-sys-color-on-surface-variant" },
  },
});
