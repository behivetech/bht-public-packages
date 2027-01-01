// GENERATED from badge.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { badge as __bht0_source } from "./badge.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    fontFamily: "Inter",
    fontWeight: "500",
    alignSelf: "flex-start",
  },
  "root~text": { fontFamily: "Inter", fontWeight: "500" },
  "--sm": {
    fontSize: 12,
    letterSpacing: 0.5004,
    paddingTop: 2,
    paddingRight: 8,
    paddingBottom: 2,
    paddingLeft: 8,
  },
  "--sm~text": { fontSize: 12, letterSpacing: 0.5004 },
  "--md": {
    fontSize: 14,
    letterSpacing: 0.0994,
    paddingTop: 4,
    paddingRight: 12,
    paddingBottom: 4,
    paddingLeft: 12,
  },
  "--md~text": { fontSize: 14, letterSpacing: 0.0994 },
});
const __bht0_light = __bhtStyleSheet.create({
  "--default": { backgroundColor: "#e2e2e2", color: "#474747" },
  "--default~text": { color: "#474747" },
  "--primary": { backgroundColor: "#e8ddff", color: "#4c3e76" },
  "--primary~text": { color: "#4c3e76" },
  "--success": {
    backgroundColor: "rgba(72, 187, 120, 0.15)",
    color: "#006d3c",
  },
  "--success~text": { color: "#006d3c" },
  "--warning": {
    backgroundColor: "rgba(237, 137, 54, 0.15)",
    color: "#914a00",
  },
  "--warning~text": { color: "#914a00" },
  "--error": { backgroundColor: "#ffdad6", color: "#93000a" },
  "--error~text": { color: "#93000a" },
  "--info": { backgroundColor: "rgba(66, 153, 225, 0.15)", color: "#005a96" },
  "--info~text": { color: "#005a96" },
});
const __bht0_dark = __bhtStyleSheet.create({
  "--default": { backgroundColor: "#353535", color: "#c6c6c6" },
  "--default~text": { color: "#c6c6c6" },
  "--primary": { backgroundColor: "#4c3e76", color: "#e8ddff" },
  "--primary~text": { color: "#e8ddff" },
  "--success": {
    backgroundColor: "rgba(72, 187, 120, 0.15)",
    color: "#64c58d",
  },
  "--success~text": { color: "#64c58d" },
  "--warning": {
    backgroundColor: "rgba(237, 137, 54, 0.15)",
    color: "#f09f5b",
  },
  "--warning~text": { color: "#f09f5b" },
  "--error": { backgroundColor: "#93000a", color: "#ffdad6" },
  "--error~text": { color: "#ffdad6" },
  "--info": { backgroundColor: "rgba(66, 153, 225, 0.15)", color: "#9ecaff" },
  "--info~text": { color: "#9ecaff" },
});
export const badge: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Badge", {
  structure: {
    variants: {
      sm: { children: {} },
      md: { children: {} },
      default: { children: {} },
      primary: { children: {} },
      success: { children: {} },
      warning: { children: {} },
      error: { children: {} },
      info: { children: {} },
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
      { key: "--default", when: { variant: "default" } },
      { key: "--primary", when: { variant: "primary" } },
      { key: "--success", when: { variant: "success" } },
      { key: "--warning", when: { variant: "warning" } },
      { key: "--error", when: { variant: "error" } },
      { key: "--info", when: { variant: "info" } },
    ],
    children: {},
  },
  tokens: {
    "--default": {
      backgroundColor: "md-sys-color-surface-container-highest",
      color: "md-sys-color-on-surface-variant",
    },
    "--default~text": { color: "md-sys-color-on-surface-variant" },
    "--primary": {
      backgroundColor: "md-sys-color-primary-container",
      color: "md-sys-color-on-primary-container",
    },
    "--primary~text": { color: "md-sys-color-on-primary-container" },
    "--success": {
      backgroundColor: "color-success-surface",
      color: "color-success-text",
    },
    "--success~text": { color: "color-success-text" },
    "--warning": {
      backgroundColor: "color-warning-surface",
      color: "color-warning-text",
    },
    "--warning~text": { color: "color-warning-text" },
    "--error": {
      backgroundColor: "md-sys-color-error-container",
      color: "md-sys-color-on-error-container",
    },
    "--error~text": { color: "md-sys-color-on-error-container" },
    "--info": {
      backgroundColor: "color-info-surface",
      color: "color-info-text",
    },
    "--info~text": { color: "color-info-text" },
  },
});
