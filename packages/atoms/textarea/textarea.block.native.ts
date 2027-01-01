// GENERATED from textarea.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { textarea as __bht0_source } from "./textarea.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "--disabled": { opacity: 0.45 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    width: "100%",
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5008,
    color: "#1b1b1b",
    backgroundColor: "transparent",
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderStyle: "solid",
    borderTopColor: "#777777",
    borderRightColor: "#777777",
    borderBottomColor: "#777777",
    borderLeftColor: "#777777",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    textAlignVertical: "top",
  },
  "root::placeholder": { color: "#777777" },
  "root~text": {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5008,
    color: "#1b1b1b",
  },
  "--focused": {
    borderTopColor: "#64558f",
    borderRightColor: "#64558f",
    borderBottomColor: "#64558f",
    borderLeftColor: "#64558f",
    outlineWidth: 1,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: -2,
  },
  "--invalid": {
    borderTopColor: "#ba1a1a",
    borderRightColor: "#ba1a1a",
    borderBottomColor: "#ba1a1a",
    borderLeftColor: "#ba1a1a",
    outlineColor: "#ba1a1a",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    width: "100%",
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5008,
    color: "#e2e2e2",
    backgroundColor: "transparent",
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderStyle: "solid",
    borderTopColor: "#919191",
    borderRightColor: "#919191",
    borderBottomColor: "#919191",
    borderLeftColor: "#919191",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    textAlignVertical: "top",
  },
  "root::placeholder": { color: "#919191" },
  "root~text": {
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5008,
    color: "#e2e2e2",
  },
  "--focused": {
    borderTopColor: "#cebdfe",
    borderRightColor: "#cebdfe",
    borderBottomColor: "#cebdfe",
    borderLeftColor: "#cebdfe",
    outlineWidth: 1,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: -2,
  },
  "--invalid": {
    borderTopColor: "#ffb4ab",
    borderRightColor: "#ffb4ab",
    borderBottomColor: "#ffb4ab",
    borderLeftColor: "#ffb4ab",
    outlineColor: "#ffb4ab",
  },
});
export const textarea: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Textarea", {
  structure: {
    variants: {
      focused: { children: {} },
      invalid: { a11y: { invalid: true }, children: {} },
      disabled: { a11y: { disabled: true }, children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--focused", when: { variant: "focused" } },
      { key: "--invalid", when: { variant: "invalid" } },
      { key: "--disabled", when: { variant: "disabled" } },
    ],
    children: {},
  },
  tokens: {
    root: {
      color: "md-sys-color-on-surface",
      borderTopColor: "md-sys-color-outline",
      borderRightColor: "md-sys-color-outline",
      borderBottomColor: "md-sys-color-outline",
      borderLeftColor: "md-sys-color-outline",
    },
    "root::placeholder": { color: "md-sys-color-outline" },
    "root~text": { color: "md-sys-color-on-surface" },
    "--focused": {
      borderTopColor: "md-sys-color-primary",
      borderRightColor: "md-sys-color-primary",
      borderBottomColor: "md-sys-color-primary",
      borderLeftColor: "md-sys-color-primary",
      outlineColor: "md-sys-color-primary",
    },
    "--invalid": {
      borderTopColor: "md-sys-color-error",
      borderRightColor: "md-sys-color-error",
      borderBottomColor: "md-sys-color-error",
      borderLeftColor: "md-sys-color-error",
      outlineColor: "md-sys-color-error",
    },
  },
});
