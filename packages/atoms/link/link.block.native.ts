// GENERATED from link.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { link as __bht0_source } from "./link.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __external: { display: "flex", flexDirection: "row", alignItems: "center" },
  __icon: { flexShrink: 0 },
  __hint: {
    position: "absolute",
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    overflow: "hidden",
  },
});
const __bht0_light = __bhtStyleSheet.create({
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
  "--inline": {
    color: "#64558f",
    textDecorationLine: "underline",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  "--inline:hover": { color: "#4c3e76" },
  "--inline:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
  "--inline~text": { color: "#64558f", textDecorationLine: "underline" },
  "--standalone": {
    color: "#64558f",
    textDecorationLine: "none",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    alignItems: "center",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 44,
  },
  "--standalone:hover": { color: "#4c3e76", textDecorationLine: "underline" },
  "--standalone:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
    textDecorationLine: "underline",
  },
  "--standalone~text": {
    color: "#64558f",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--bare": { color: "#1b1b1b" },
  "--bare~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
  "--inline": {
    color: "#cebdfe",
    textDecorationLine: "underline",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  },
  "--inline:hover": { color: "#e8ddff" },
  "--inline:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
  "--inline~text": { color: "#cebdfe", textDecorationLine: "underline" },
  "--standalone": {
    color: "#cebdfe",
    textDecorationLine: "none",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    alignItems: "center",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 44,
  },
  "--standalone:hover": { color: "#e8ddff", textDecorationLine: "underline" },
  "--standalone:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
    textDecorationLine: "underline",
  },
  "--standalone~text": {
    color: "#cebdfe",
    textDecorationLine: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
  },
  "--bare": { color: "#e2e2e2" },
  "--bare~text": { color: "#e2e2e2" },
});
export const link: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Link", {
  structure: {
    a11y: { role: "link" },
    children: { external: {}, icon: {}, hint: {} },
    variants: {
      inline: { children: {} },
      standalone: { children: {} },
      bare: { children: {} },
      external: { children: {} },
      inlineBlock: { children: {} },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root:focusVisible", when: { state: "focusVisible" } },
      { key: "--inline", when: { variant: "inline" } },
      { key: "--standalone", when: { variant: "standalone" } },
      { key: "--bare", when: { variant: "bare" } },
      { key: "--inline:hover", when: { variant: "inline", state: "hover" } },
      {
        key: "--inline:focusVisible",
        when: { variant: "inline", state: "focusVisible" },
      },
      {
        key: "--standalone:hover",
        when: { variant: "standalone", state: "hover" },
      },
      {
        key: "--standalone:focusVisible",
        when: { variant: "standalone", state: "focusVisible" },
      },
    ],
    children: {
      external: [
        { key: "--inline~text", when: { variant: "inline" } },
        { key: "--standalone~text", when: { variant: "standalone" } },
        { key: "--bare~text", when: { variant: "bare" } },
        { key: "__external" },
      ],
      icon: [
        { key: "--inline~text", when: { variant: "inline" } },
        { key: "--standalone~text", when: { variant: "standalone" } },
        { key: "--bare~text", when: { variant: "bare" } },
        { key: "__icon" },
      ],
      hint: [
        { key: "--inline~text", when: { variant: "inline" } },
        { key: "--standalone~text", when: { variant: "standalone" } },
        { key: "--bare~text", when: { variant: "bare" } },
        { key: "__hint" },
      ],
    },
  },
  tokens: {
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    "--inline": { color: "md-sys-color-primary" },
    "--inline:hover": { color: "md-sys-color-on-primary-container" },
    "--inline:focusVisible": { outlineColor: "md-sys-color-primary" },
    "--inline~text": { color: "md-sys-color-primary" },
    "--standalone": { color: "md-sys-color-primary" },
    "--standalone:hover": { color: "md-sys-color-on-primary-container" },
    "--standalone:focusVisible": { outlineColor: "md-sys-color-primary" },
    "--standalone~text": { color: "md-sys-color-primary" },
    "--bare": { color: "md-sys-color-on-surface" },
    "--bare~text": { color: "md-sys-color-on-surface" },
  },
});
