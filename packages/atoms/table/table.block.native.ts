// GENERATED from table.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { table as __bht0_source } from "./table.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { width: "100%" },
  __row: { flexDirection: "row" },
  __bodyRow: { flexDirection: "row" },
});
const __bht0_light = __bhtStyleSheet.create({
  __headerCell: {
    textAlign: "left",
    paddingTop: 8,
    paddingRight: 16,
    paddingBottom: 8,
    paddingLeft: 16,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#474747",
    backgroundColor: "#eeeeee",
    borderBottomWidth: 1,
    borderBottomColor: "#c6c6c6",
    borderStyle: "solid",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
  __cell: {
    position: "relative",
    paddingTop: 12,
    paddingRight: 16,
    paddingBottom: 12,
    paddingLeft: 16,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#1b1b1b",
    borderBottomWidth: 1,
    borderBottomColor: "#c6c6c6",
    borderStyle: "solid",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __headerCell: {
    textAlign: "left",
    paddingTop: 8,
    paddingRight: 16,
    paddingBottom: 8,
    paddingLeft: 16,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#c6c6c6",
    backgroundColor: "#1f1f1f",
    borderBottomWidth: 1,
    borderBottomColor: "#474747",
    borderStyle: "solid",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
  __cell: {
    position: "relative",
    paddingTop: 12,
    paddingRight: 16,
    paddingBottom: 12,
    paddingLeft: 16,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#e2e2e2",
    borderBottomWidth: 1,
    borderBottomColor: "#474747",
    borderStyle: "solid",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
});
export const table: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Table", {
  structure: { children: { row: {}, bodyRow: {}, headerCell: {}, cell: {} } },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      row: [{ key: "__row" }],
      bodyRow: [{ key: "__bodyRow" }],
      headerCell: [{ key: "__headerCell" }],
      cell: [{ key: "__cell" }],
    },
  },
  tokens: {
    __headerCell: {
      color: "md-sys-color-on-surface-variant",
      backgroundColor: "md-sys-color-surface-container",
      borderBottomColor: "md-sys-color-outline-variant",
    },
    __cell: {
      color: "md-sys-color-on-surface",
      borderBottomColor: "md-sys-color-outline-variant",
    },
  },
});
