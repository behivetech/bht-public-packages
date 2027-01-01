// GENERATED from confirm-dialog.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { confirmDialog as __bht0_source } from "./confirm-dialog.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __actions: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-end",
    rowGap: 12,
    columnGap: 12,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __message: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#474747",
    marginTop: 0,
    marginRight: 0,
    marginBottom: 20,
    marginLeft: 0,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __message: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#c6c6c6",
    marginTop: 0,
    marginRight: 0,
    marginBottom: 20,
    marginLeft: 0,
  },
});
export const confirmDialog: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__ConfirmDialog", {
  structure: { children: { message: {}, actions: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [],
    children: {
      message: [{ key: "__message" }],
      actions: [{ key: "__actions" }],
    },
  },
  tokens: { __message: { color: "md-sys-color-on-surface-variant" } },
});
