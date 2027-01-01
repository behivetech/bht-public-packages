// GENERATED from empty-state.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { emptyState as __bht0_source } from "./empty-state.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __icon: { fontSize: 40, opacity: 0.4, lineHeight: 40 },
  __description: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
  },
  __action: { display: "flex", flexDirection: "row" },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: 16,
    columnGap: 16,
    textAlign: "center",
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
  },
  "root~text": {
    textAlign: "center",
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: 16,
    columnGap: 16,
    textAlign: "center",
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
  },
  "root~text": {
    textAlign: "center",
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
  },
});
export const emptyState: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__EmptyState", {
  structure: { children: { icon: {}, description: {}, action: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      icon: [{ key: "root~text" }, { key: "__icon" }],
      description: [{ key: "root~text" }, { key: "__description" }],
      action: [{ key: "root~text" }, { key: "__action" }],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface-variant" },
    "root~text": { color: "md-sys-color-on-surface-variant" },
  },
});
