// GENERATED from tab.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { tab as __bht0_source } from "./tab.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root:pressed": { opacity: 0.88 },
  __label: { textAlign: "center" },
  "--disabled": { opacity: 0.45 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    position: "relative",
    minHeight: 48,
    paddingTop: 0,
    paddingRight: 16,
    paddingBottom: 0,
    paddingLeft: 16,
    backgroundColor: "transparent",
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    borderStyle: "solid",
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
  "root~text": {
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--selected": {
    color: "#1b1b1b",
    borderBottomWidth: 3,
    borderBottomColor: "#64558f",
    borderStyle: "solid",
  },
  "--selected~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    position: "relative",
    minHeight: 48,
    paddingTop: 0,
    paddingRight: 16,
    paddingBottom: 0,
    paddingLeft: 16,
    backgroundColor: "transparent",
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    borderStyle: "solid",
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
  "root~text": {
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--selected": {
    color: "#e2e2e2",
    borderBottomWidth: 3,
    borderBottomColor: "#cebdfe",
    borderStyle: "solid",
  },
  "--selected~text": { color: "#e2e2e2" },
});
export const tab: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Tab", {
  structure: {
    a11y: { role: "tab" },
    children: { label: {} },
    variants: {
      selected: { a11y: { selected: true }, children: {} },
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
      { key: "root:focusVisible", when: { state: "focusVisible" } },
      { key: "root:pressed", when: { state: "pressed" } },
      { key: "--selected", when: { variant: "selected" } },
      { key: "--disabled", when: { variant: "disabled" } },
    ],
    children: {
      label: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__label" },
      ],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface-variant" },
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    "root~text": { color: "md-sys-color-on-surface-variant" },
    "--selected": {
      color: "md-sys-color-on-surface",
      borderBottomColor: "md-sys-color-primary",
    },
    "--selected~text": { color: "md-sys-color-on-surface" },
  },
});
