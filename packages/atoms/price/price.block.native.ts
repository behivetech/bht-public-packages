// GENERATED from price.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { priceBlock as __bht0_source } from "./price.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "--sm": {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--sm~text": {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--md": {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
  },
  "--md~text": {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
  },
  "--lg": {
    fontFamily: "Inter",
    fontSize: 24,
    fontWeight: "400",
    lineHeight: 32,
    letterSpacing: 0,
  },
  "--lg~text": {
    fontFamily: "Inter",
    fontSize: 24,
    fontWeight: "400",
    lineHeight: 32,
    letterSpacing: 0,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: { color: "#1b1b1b", alignSelf: "flex-start" },
  "root~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: { color: "#e2e2e2", alignSelf: "flex-start" },
  "root~text": { color: "#e2e2e2" },
});
export const priceBlock: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Price", {
  structure: {
    variants: {
      sm: { children: {} },
      md: { children: {} },
      lg: { children: {} },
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
    ],
    children: {},
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
  },
});
