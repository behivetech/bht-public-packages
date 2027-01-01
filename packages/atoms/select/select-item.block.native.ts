// GENERATED from select-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { selectItem as __bht0_source } from "./select-item.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root:pressed": { opacity: 0.88 },
  __main: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  __label: { flexShrink: 1 },
  __indicator: {
    width: 12,
    height: 12,
    flexShrink: 0,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    lineHeight: 12,
  },
  __icon: { width: "100%", height: "100%" },
  __swatch: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    marginEnd: 8,
  },
  "--disabled": { opacity: 0.4, pointerEvents: "none" },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 8,
    minHeight: 48,
    minWidth: 48,
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#1b1b1b",
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: -3,
  },
  "root~text": {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#1b1b1b",
  },
  "--selected": { backgroundColor: "#e8def8", color: "#494458" },
  "--selected~text": { color: "#494458" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 8,
    minHeight: 48,
    minWidth: 48,
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#e2e2e2",
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: -3,
  },
  "root~text": {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#e2e2e2",
  },
  "--selected": { backgroundColor: "#494458", color: "#e8def8" },
  "--selected~text": { color: "#e8def8" },
});
export const selectItem: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__SelectItem", {
  structure: {
    a11y: { role: "option" },
    children: { main: {}, label: {}, indicator: {}, icon: {}, swatch: {} },
    variants: {
      highlighted: { children: {} },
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
      main: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__main" },
      ],
      label: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__label" },
      ],
      indicator: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__indicator" },
      ],
      icon: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__icon" },
      ],
      swatch: [
        { key: "root~text" },
        { key: "--selected~text", when: { variant: "selected" } },
        { key: "__swatch" },
      ],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    "root~text": { color: "md-sys-color-on-surface" },
    "--selected": {
      backgroundColor: "md-sys-color-secondary-container",
      color: "md-sys-color-on-secondary-container",
    },
    "--selected~text": { color: "md-sys-color-on-secondary-container" },
  },
});
