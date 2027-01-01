// GENERATED from dropdown-menu-item.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { dropdownMenuItem as __bht0_source } from "./dropdown-menu-item.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root:pressed": { opacity: 0.88 },
  __icon: { display: "flex", flexDirection: "row", marginEnd: 12 },
  "--disabled": { opacity: 0.4, pointerEvents: "none" },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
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
  __check: { marginStart: 12, color: "#64558f" },
  "--checked": { backgroundColor: "#e8def8", color: "#494458" },
  "--checked~text": { color: "#494458" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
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
  __check: { marginStart: 12, color: "#cebdfe" },
  "--checked": { backgroundColor: "#494458", color: "#e8def8" },
  "--checked~text": { color: "#e8def8" },
});
export const dropdownMenuItem: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__DropdownMenuItem", {
  structure: {
    a11y: { role: "menuitem" },
    children: { icon: {}, label: {}, check: {} },
    variants: {
      highlighted: { children: {} },
      checked: { a11y: { checked: true }, children: {} },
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
      { key: "--checked", when: { variant: "checked" } },
      { key: "--disabled", when: { variant: "disabled" } },
    ],
    children: {
      icon: [
        { key: "root~text" },
        { key: "--checked~text", when: { variant: "checked" } },
        { key: "__icon" },
      ],
      label: [
        { key: "root~text" },
        { key: "--checked~text", when: { variant: "checked" } },
      ],
      check: [
        { key: "root~text" },
        { key: "--checked~text", when: { variant: "checked" } },
        { key: "__check" },
      ],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    "root~text": { color: "md-sys-color-on-surface" },
    __check: { color: "md-sys-color-primary" },
    "--checked": {
      backgroundColor: "md-sys-color-secondary-container",
      color: "md-sys-color-on-secondary-container",
    },
    "--checked~text": { color: "md-sys-color-on-secondary-container" },
  },
});
