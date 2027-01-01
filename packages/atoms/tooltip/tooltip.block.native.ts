// GENERATED from tooltip.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { tooltip as __bht0_source } from "./tooltip.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __disabledTrigger: {
    display: "flex",
    flexDirection: "row",
    position: "relative",
  },
  "--sideTop__content": { marginBottom: 8 },
  "--sideBottom__content": { marginTop: 8 },
  "--sideLeft__content": { marginRight: 8 },
  "--sideRight__content": { marginLeft: 8 },
});
const __bht0_light = __bhtStyleSheet.create({
  __content: {
    paddingTop: 4,
    paddingRight: 8,
    paddingBottom: 4,
    paddingLeft: 8,
    backgroundColor: "#303030",
    color: "#f1f1f1",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    maxWidth: 256,
    elevation: 8,
    minWidth: 96,
    textAlign: "center",
  },
  "__disabledTrigger:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __content: {
    paddingTop: 4,
    paddingRight: 8,
    paddingBottom: 4,
    paddingLeft: 8,
    backgroundColor: "#e2e2e2",
    color: "#303030",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    maxWidth: 256,
    elevation: 8,
    minWidth: 96,
    textAlign: "center",
  },
  "__disabledTrigger:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
});
export const tooltip: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Tooltip", {
  structure: {
    children: {
      content: {},
      arrow: {},
      disabledTrigger: { a11y: { role: "group" } },
    },
    variants: {
      sideTop: { children: { content: {} } },
      sideBottom: { children: { content: {} } },
      sideLeft: { children: { content: {} } },
      sideRight: { children: { content: {} } },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [],
    children: {
      content: [
        { key: "__content" },
        { key: "--sideTop__content", when: { variant: "sideTop" } },
        { key: "--sideBottom__content", when: { variant: "sideBottom" } },
        { key: "--sideLeft__content", when: { variant: "sideLeft" } },
        { key: "--sideRight__content", when: { variant: "sideRight" } },
      ],
      arrow: [],
      disabledTrigger: [
        { key: "__disabledTrigger" },
        {
          key: "__disabledTrigger:focusVisible",
          when: { state: "focusVisible" },
        },
      ],
    },
  },
  tokens: {
    __content: {
      backgroundColor: "md-sys-color-inverse-surface",
      color: "md-sys-color-inverse-on-surface",
    },
    "__disabledTrigger:focusVisible": { outlineColor: "md-sys-color-primary" },
  },
});
