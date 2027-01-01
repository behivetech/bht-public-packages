// GENERATED from progress-bar-fill.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { progressBarFill as __bht0_source } from "./progress-bar-fill.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    height: "100%",
    minWidth: 6,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: "#64558f",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    height: "100%",
    minWidth: 6,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: "#cebdfe",
  },
});
export const progressBarFill: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__ProgressBarFill", {
  structure: {},
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: { root: [{ key: "root" }], children: {} },
  tokens: { root: { backgroundColor: "md-sys-color-primary" } },
});
