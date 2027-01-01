// GENERATED from image-card.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { imageCard as __bht0_source } from "./image-card.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { position: "relative", overflow: "hidden" },
  __content: { display: "flex", flexDirection: "column" },
  __body: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    paddingTop: 16,
    paddingRight: 16,
    paddingBottom: 16,
    paddingLeft: 16,
  },
  __link: { textDecorationLine: "none" },
});
const __bht0_light = __bhtStyleSheet.create({
  __title: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#1b1b1b",
  },
  __subtitle: {
    marginTop: 4,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#474747",
    overflow: "hidden",
  },
  __meta: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 8,
    marginTop: "auto",
    paddingTop: 12,
    color: "#1b1b1b",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __title: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#e2e2e2",
  },
  __subtitle: {
    marginTop: 4,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#c6c6c6",
    overflow: "hidden",
  },
  __meta: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 8,
    marginTop: "auto",
    paddingTop: 12,
    color: "#e2e2e2",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
export const imageCard: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__ImageCard", {
  structure: {
    children: {
      content: {},
      body: {},
      title: {},
      subtitle: {},
      meta: {},
      link: {},
    },
    variants: { linked: { children: {} } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      content: [{ key: "__content" }],
      body: [{ key: "__body" }],
      title: [{ key: "__title" }],
      subtitle: [{ key: "__subtitle" }],
      meta: [{ key: "__meta" }],
      link: [{ key: "__link" }],
    },
  },
  tokens: {
    __title: { color: "md-sys-color-on-surface" },
    __subtitle: { color: "md-sys-color-on-surface-variant" },
    __meta: { color: "md-sys-color-on-surface" },
  },
});
