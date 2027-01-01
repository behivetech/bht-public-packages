// GENERATED from progress-bar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { progressBar as __bht0_source } from "./progress-bar.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __track: {
    width: 96,
    height: 6,
    flexShrink: 0,
    flexDirection: "row",
    overflow: "hidden",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: "#e2e2e2",
  },
  __value: {
    flexShrink: 0,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.5004,
    color: "#1b1b1b",
  },
  __caption: {
    flexShrink: 0,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#474747",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __track: {
    width: 96,
    height: 6,
    flexShrink: 0,
    flexDirection: "row",
    overflow: "hidden",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    backgroundColor: "#353535",
  },
  __value: {
    flexShrink: 0,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.5004,
    color: "#e2e2e2",
  },
  __caption: {
    flexShrink: 0,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#c6c6c6",
  },
});
export const progressBar: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__ProgressBar", {
  structure: {
    a11y: { role: "progressbar" },
    children: { track: {}, value: {}, caption: {} },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      track: [{ key: "__track" }],
      value: [{ key: "__value" }],
      caption: [{ key: "__caption" }],
    },
  },
  tokens: {
    __track: { backgroundColor: "md-sys-color-surface-container-highest" },
    __value: { color: "md-sys-color-on-surface" },
    __caption: { color: "md-sys-color-on-surface-variant" },
  },
});
