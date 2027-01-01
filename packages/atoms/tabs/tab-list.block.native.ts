// GENERATED from tab-list.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { tabList as __bht0_source } from "./tab-list.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({ __row: { flexGrow: 1 } });
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#c6c6c6",
    borderStyle: "solid",
    flexGrow: 0,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#474747",
    borderStyle: "solid",
    flexGrow: 0,
  },
});
export const tabList: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__TabList", {
  structure: { children: { row: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: { root: [{ key: "root" }], children: { row: [{ key: "__row" }] } },
  tokens: { root: { borderBottomColor: "md-sys-color-outline-variant" } },
});
