// GENERATED from spinner.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { spinner as __bht0_source } from "./spinner.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  "--sm__circle": {
    width: 16,
    height: 16,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  "--sm__indicator": { width: 16, height: 16, transform: [{ scale: 0.8 }] },
  "--md__circle": {
    width: 24,
    height: 24,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  "--md__indicator": { width: 24, height: 24, transform: [{ scale: 1.2 }] },
  "--lg__circle": {
    width: 40,
    height: 40,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __circle: {
    borderStyle: "solid",
    borderTopColor: "#64558f",
    borderRightColor: "#e8def8",
    borderBottomColor: "#e8def8",
    borderLeftColor: "#e8def8",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __circle: {
    borderStyle: "solid",
    borderTopColor: "#cebdfe",
    borderRightColor: "#494458",
    borderBottomColor: "#494458",
    borderLeftColor: "#494458",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
});
export const spinner: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Spinner", {
  structure: {
    children: { circle: {}, indicator: {} },
    variants: {
      sm: { children: { circle: {}, indicator: {} } },
      md: { children: { circle: {}, indicator: {} } },
      lg: { children: { circle: {} } },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      circle: [
        { key: "__circle" },
        { key: "--sm__circle", when: { variant: "sm" } },
        { key: "--md__circle", when: { variant: "md" } },
        { key: "--lg__circle", when: { variant: "lg" } },
      ],
      indicator: [
        { key: "--sm__indicator", when: { variant: "sm" } },
        { key: "--md__indicator", when: { variant: "md" } },
      ],
    },
  },
  tokens: {
    __circle: {
      borderTopColor: "md-sys-color-primary",
      borderRightColor: "md-sys-color-secondary-container",
      borderBottomColor: "md-sys-color-secondary-container",
      borderLeftColor: "md-sys-color-secondary-container",
    },
  },
});
