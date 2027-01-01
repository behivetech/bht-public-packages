// GENERATED from icon.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { icon as __bht0_source } from "./icon.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "--sm": { width: 16, height: 16 },
  "--md": { width: 20, height: 20 },
  "--lg": { width: 24, height: 24 },
  "--xl": { width: 40, height: 40 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: { flexShrink: 0, color: "#1b1b1b" },
  "root~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: { flexShrink: 0, color: "#e2e2e2" },
  "root~text": { color: "#e2e2e2" },
});
export const icon: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Icon", {
  structure: {
    variants: {
      sm: { children: {} },
      md: { children: {} },
      lg: { children: {} },
      xl: { children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--sm", when: { variant: "sm" } },
      { key: "--md", when: { variant: "md" } },
      { key: "--lg", when: { variant: "lg" } },
      { key: "--xl", when: { variant: "xl" } },
    ],
    children: {},
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
  },
});
