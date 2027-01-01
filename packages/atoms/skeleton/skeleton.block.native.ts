// GENERATED from skeleton.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { skeleton as __bht0_source } from "./skeleton.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { maxWidth: "100%", rowGap: 8, columnGap: 8 },
  __lineShort: { width: "60%" },
  "__line:notFirst": { marginTop: 8 },
  "__line:lastOfMany": { width: "60%" },
});
const __bht0_light = __bhtStyleSheet.create({
  __line: {
    height: 14,
    backgroundColor: "#c6c6c6",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  "--heading": {
    backgroundColor: "#c6c6c6",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    width: "40%",
    height: 28,
  },
  "--rect": {
    backgroundColor: "#c6c6c6",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 12,
    height: 128,
  },
  "--circle": {
    backgroundColor: "#c6c6c6",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    width: 40,
    height: 40,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __line: {
    height: 14,
    backgroundColor: "#474747",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  "--heading": {
    backgroundColor: "#474747",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    width: "40%",
    height: 28,
  },
  "--rect": {
    backgroundColor: "#474747",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 12,
    height: 128,
  },
  "--circle": {
    backgroundColor: "#474747",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    width: 40,
    height: 40,
  },
});
export const skeleton: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Skeleton", {
  structure: {
    children: { lineShort: {}, line: {} },
    variants: {
      text: { children: {} },
      heading: { children: {} },
      rect: { children: {} },
      circle: { children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--heading", when: { variant: "heading" } },
      { key: "--rect", when: { variant: "rect" } },
      { key: "--circle", when: { variant: "circle" } },
    ],
    children: {
      lineShort: [{ key: "__lineShort" }],
      line: [
        { key: "__line" },
        { key: "__line:notFirst", when: { nth: "notFirst" } },
        { key: "__line:lastOfMany", when: { nth: "lastOfMany" } },
      ],
    },
  },
  tokens: {
    __line: { backgroundColor: "md-sys-color-outline-variant" },
    "--heading": { backgroundColor: "md-sys-color-outline-variant" },
    "--rect": { backgroundColor: "md-sys-color-outline-variant" },
    "--circle": { backgroundColor: "md-sys-color-outline-variant" },
  },
});
