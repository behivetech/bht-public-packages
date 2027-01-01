// GENERATED from image-card-media.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { imageCardMedia as __bht0_source } from "./image-card-media.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __image: { width: "100%", height: "100%" },
  "--aspect_4_5": { aspectRatio: 0.8 },
  "--aspect_1_1": { aspectRatio: 1 },
  "--aspect_3_2": { aspectRatio: 1.5 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    position: "relative",
    overflow: "hidden",
    flexShrink: 0,
    width: "100%",
    backgroundColor: "#e2e2e2",
  },
  __fallback: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    color: "#474747",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    position: "relative",
    overflow: "hidden",
    flexShrink: 0,
    width: "100%",
    backgroundColor: "#353535",
  },
  __fallback: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    color: "#c6c6c6",
  },
});
export const imageCardMedia: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__ImageCardMedia", {
  structure: {
    children: { image: {}, fallback: {} },
    variants: {
      aspect_4_5: { children: {} },
      aspect_1_1: { children: {} },
      aspect_3_2: { children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--aspect_4_5", when: { variant: "aspect_4_5" } },
      { key: "--aspect_1_1", when: { variant: "aspect_1_1" } },
      { key: "--aspect_3_2", when: { variant: "aspect_3_2" } },
    ],
    children: {
      image: [{ key: "__image" }],
      fallback: [{ key: "__fallback" }],
    },
  },
  tokens: {
    root: { backgroundColor: "md-sys-color-surface-container-highest" },
    __fallback: { color: "md-sys-color-on-surface-variant" },
  },
});
