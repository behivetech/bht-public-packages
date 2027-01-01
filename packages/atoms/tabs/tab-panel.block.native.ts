// GENERATED from tab-panel.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { tabPanel as __bht0_source } from "./tab-panel.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "--unselected": { display: "none" },
});
const __bht0_light = __bhtStyleSheet.create({
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#64558f",
    outlineOffset: 2,
  },
  __panelText: {
    color: "#1b1b1b",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  "root:focusVisible": {
    outlineWidth: 3,
    outlineStyle: "solid",
    outlineColor: "#cebdfe",
    outlineOffset: 2,
  },
  __panelText: {
    color: "#e2e2e2",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
export const tabPanel: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__TabPanel", {
  structure: {
    a11y: { role: "tabpanel" },
    children: { panelText: {} },
    variants: { unselected: { children: {} } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root:focusVisible", when: { state: "focusVisible" } },
      { key: "--unselected", when: { variant: "unselected" } },
    ],
    children: { panelText: [{ key: "__panelText" }] },
  },
  tokens: {
    "root:focusVisible": { outlineColor: "md-sys-color-primary" },
    __panelText: { color: "md-sys-color-on-surface" },
  },
});
