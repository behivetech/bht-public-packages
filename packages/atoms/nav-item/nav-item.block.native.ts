// GENERATED from nav-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { navItem as __bht0_source } from "./nav-item.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __icon: { fontSize: 16, width: 18, textAlign: "center", flexShrink: 0 },
  "--disabled": { opacity: 0.45 },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    color: "#474747",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    minHeight: 36,
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
  "root~text": {
    color: "#474747",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--active": { backgroundColor: "#e8def8", color: "#494458" },
  "--active~text": { color: "#494458" },
  "--primary": { color: "#64558f" },
  "--primary~text": { color: "#64558f" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    color: "#c6c6c6",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    minHeight: 36,
  },
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
  "root~text": {
    color: "#c6c6c6",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--active": { backgroundColor: "#494458", color: "#e8def8" },
  "--active~text": { color: "#e8def8" },
  "--primary": { color: "#cebdfe" },
  "--primary~text": { color: "#cebdfe" },
});
export const navItem: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__NavItem", {
  structure: {
    a11y: { role: "link" },
    hitSlop: 4,
    children: { label: {}, icon: {} },
    variants: {
      active: { children: {} },
      primary: { children: {} },
      dense: { children: {} },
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
      { key: "--active", when: { variant: "active" } },
      { key: "--primary", when: { variant: "primary" } },
      { key: "--disabled", when: { variant: "disabled" } },
    ],
    children: {
      label: [
        { key: "root~text" },
        { key: "--active~text", when: { variant: "active" } },
        { key: "--primary~text", when: { variant: "primary" } },
      ],
      icon: [
        { key: "root~text" },
        { key: "--active~text", when: { variant: "active" } },
        { key: "--primary~text", when: { variant: "primary" } },
        { key: "__icon" },
      ],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface-variant" },
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    "root~text": { color: "md-sys-color-on-surface-variant" },
    "--active": {
      backgroundColor: "md-sys-color-secondary-container",
      color: "md-sys-color-on-secondary-container",
    },
    "--active~text": { color: "md-sys-color-on-secondary-container" },
    "--primary": { color: "md-sys-color-primary" },
    "--primary~text": { color: "md-sys-color-primary" },
  },
});
