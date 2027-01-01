// GENERATED from site-header.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { siteHeader as __bht0_source } from "./site-header.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __bar: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 16,
    columnGap: 16,
    minHeight: 64,
    paddingTop: 8,
    paddingRight: 16,
    paddingBottom: 8,
    paddingLeft: 16,
  },
  __brand: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    flexShrink: 1,
  },
  __end: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
  },
  __nav: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 4,
    columnGap: 4,
  },
  __actions: { display: "flex", flexDirection: "row", alignItems: "center" },
  __menu: { display: "flex", flexDirection: "row" },
  __drawerNav: {
    display: "flex",
    flexDirection: "column",
    rowGap: 8,
    columnGap: 8,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    backgroundColor: "#f9f9f9",
    color: "#1b1b1b",
    borderBottomWidth: 1,
    borderBottomColor: "#c6c6c6",
    borderStyle: "solid",
  },
  "root~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    backgroundColor: "#131313",
    color: "#e2e2e2",
    borderBottomWidth: 1,
    borderBottomColor: "#474747",
    borderStyle: "solid",
  },
  "root~text": { color: "#e2e2e2" },
});
export const siteHeader: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__SiteHeader", {
  structure: {
    children: {
      bar: {},
      brand: {},
      end: {},
      nav: {},
      actions: {},
      menu: {},
      drawerNav: {},
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      bar: [{ key: "root~text" }, { key: "__bar" }],
      brand: [{ key: "root~text" }, { key: "__brand" }],
      end: [{ key: "root~text" }, { key: "__end" }],
      nav: [{ key: "root~text" }, { key: "__nav" }],
      actions: [{ key: "root~text" }, { key: "__actions" }],
      menu: [{ key: "root~text" }, { key: "__menu" }],
      drawerNav: [{ key: "root~text" }, { key: "__drawerNav" }],
    },
  },
  tokens: {
    root: {
      backgroundColor: "md-sys-color-surface",
      color: "md-sys-color-on-surface",
      borderBottomColor: "md-sys-color-outline-variant",
    },
    "root~text": { color: "md-sys-color-on-surface" },
  },
});
