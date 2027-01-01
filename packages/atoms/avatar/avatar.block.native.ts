// GENERATED from avatar.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { avatar as __bht0_source } from "./avatar.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __image: { width: "100%", height: "100%" },
  __content: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  "--sm": { width: 32, height: 32, fontSize: 12 },
  "--sm~text": { fontSize: 12 },
  "--md": { width: 40, height: 40, fontSize: 14 },
  "--md~text": { fontSize: 14 },
  "--lg": { width: 56, height: 56, fontSize: 20 },
  "--lg~text": { fontSize: 20 },
  "--square": {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
    backgroundColor: "#e8ddff",
    color: "#4c3e76",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    fontFamily: "Inter",
    fontWeight: "500",
  },
  "root~text": { color: "#4c3e76", fontFamily: "Inter", fontWeight: "500" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
    backgroundColor: "#4c3e76",
    color: "#e8ddff",
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
    fontFamily: "Inter",
    fontWeight: "500",
  },
  "root~text": { color: "#e8ddff", fontFamily: "Inter", fontWeight: "500" },
});
export const avatar: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Avatar", {
  structure: {
    children: { image: {}, content: {} },
    variants: {
      sm: { children: {} },
      md: { children: {} },
      lg: { children: {} },
      circle: { children: {} },
      square: { children: {} },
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
      { key: "--square", when: { variant: "square" } },
    ],
    children: {
      image: [
        { key: "root~text" },
        { key: "--sm~text", when: { variant: "sm" } },
        { key: "--md~text", when: { variant: "md" } },
        { key: "--lg~text", when: { variant: "lg" } },
        { key: "__image" },
      ],
      content: [
        { key: "root~text" },
        { key: "--sm~text", when: { variant: "sm" } },
        { key: "--md~text", when: { variant: "md" } },
        { key: "--lg~text", when: { variant: "lg" } },
        { key: "__content" },
      ],
    },
  },
  tokens: {
    root: {
      backgroundColor: "md-sys-color-primary-container",
      color: "md-sys-color-on-primary-container",
    },
    "root~text": { color: "md-sys-color-on-primary-container" },
  },
});
