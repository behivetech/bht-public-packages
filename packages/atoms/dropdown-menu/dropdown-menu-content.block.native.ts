// GENERATED from dropdown-menu-content.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { dropdownMenuContent as __bht0_source } from "./dropdown-menu-content.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __opener: { alignSelf: "flex-start" },
  __layer: { flex: 1 },
  "--measuring": { opacity: 0 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    minWidth: 180,
    backgroundColor: "#eeeeee",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)",
    paddingTop: 4,
    paddingRight: 4,
    paddingBottom: 4,
    paddingLeft: 4,
    overflow: "hidden",
    position: "absolute",
    maxWidth: "100%",
  },
  __backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#000000",
    opacity: 0.32,
  },
  __heading: {
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.88,
    textTransform: "uppercase",
  },
  __separator: {
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: "#c6c6c6",
    height: 1,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    minWidth: 180,
    backgroundColor: "#1f1f1f",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)",
    paddingTop: 4,
    paddingRight: 4,
    paddingBottom: 4,
    paddingLeft: 4,
    overflow: "hidden",
    position: "absolute",
    maxWidth: "100%",
  },
  __backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#000000",
    opacity: 0.32,
  },
  __heading: {
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.88,
    textTransform: "uppercase",
  },
  __separator: {
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: "#474747",
    height: 1,
  },
});
export const dropdownMenuContent: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__DropdownMenuContent", {
  structure: {
    children: {
      opener: {},
      layer: {},
      backdrop: {},
      heading: {},
      separator: {},
    },
    variants: {
      open: { children: {} },
      closed: { children: {} },
      measuring: { children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--measuring", when: { variant: "measuring" } },
    ],
    children: {
      opener: [{ key: "__opener" }],
      layer: [{ key: "__layer" }],
      backdrop: [{ key: "__backdrop" }],
      heading: [{ key: "__heading" }],
      separator: [{ key: "__separator" }],
    },
  },
  tokens: {
    root: { backgroundColor: "md-sys-color-surface-container" },
    __backdrop: { backgroundColor: "md-sys-color-scrim" },
    __heading: { color: "md-sys-color-on-surface-variant" },
    __separator: { backgroundColor: "md-sys-color-outline-variant" },
  },
});
