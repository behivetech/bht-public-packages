// GENERATED from pagination.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { pagination as __bht0_source } from "./pagination.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root@maxSm": { rowGap: 8, columnGap: 8 },
  __rowsPerPage: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
  },
  "__labelFull@maxSm": { display: "none" },
  "__labelShort@maxSm": { display: "flex", flexDirection: "row" },
  __pageSize: { width: 80 },
  __position: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    rowGap: 8,
    columnGap: 8,
  },
  "__position@maxSm": { flexGrow: 1, justifyContent: "flex-end" },
  __spoken: { position: "absolute", overflow: "hidden" },
  __steps: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    rowGap: 4,
    columnGap: 4,
  },
  "--compact": { rowGap: 8, columnGap: 8 },
  "--compact__labelFull": { display: "none" },
  "--compact__labelShort": { display: "flex", flexDirection: "row" },
  "--compact__position": { flexGrow: 1, justifyContent: "flex-end" },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 24,
    columnGap: 24,
    color: "#1b1b1b",
  },
  "root~text": { color: "#1b1b1b" },
  __labelFull: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#474747",
  },
  __labelShort: {
    display: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#474747",
  },
  __range: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#1b1b1b",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 24,
    columnGap: 24,
    color: "#e2e2e2",
  },
  "root~text": { color: "#e2e2e2" },
  __labelFull: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#c6c6c6",
  },
  __labelShort: {
    display: "none",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#c6c6c6",
  },
  __range: {
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0.2506,
    color: "#e2e2e2",
  },
});
export const pagination: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Pagination", {
  structure: {
    children: {
      rowsPerPage: {},
      labelFull: {},
      labelShort: {},
      pageSize: {},
      position: {},
      range: {},
      spoken: {},
      steps: {},
    },
    variants: {
      compact: { children: { labelFull: {}, labelShort: {}, position: {} } },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "root@maxSm", when: { media: "maxSm" } },
      { key: "--compact", when: { variant: "compact" } },
    ],
    children: {
      rowsPerPage: [{ key: "root~text" }, { key: "__rowsPerPage" }],
      labelFull: [
        { key: "root~text" },
        { key: "__labelFull" },
        { key: "__labelFull@maxSm", when: { media: "maxSm" } },
        { key: "--compact__labelFull", when: { variant: "compact" } },
      ],
      labelShort: [
        { key: "root~text" },
        { key: "__labelShort" },
        { key: "__labelShort@maxSm", when: { media: "maxSm" } },
        { key: "--compact__labelShort", when: { variant: "compact" } },
      ],
      pageSize: [{ key: "root~text" }, { key: "__pageSize" }],
      position: [
        { key: "root~text" },
        { key: "__position" },
        { key: "__position@maxSm", when: { media: "maxSm" } },
        { key: "--compact__position", when: { variant: "compact" } },
      ],
      range: [{ key: "root~text" }, { key: "__range" }],
      spoken: [{ key: "root~text" }, { key: "__spoken" }],
      steps: [{ key: "root~text" }, { key: "__steps" }],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
    __labelFull: { color: "md-sys-color-on-surface-variant" },
    __labelShort: { color: "md-sys-color-on-surface-variant" },
    __range: { color: "md-sys-color-on-surface" },
  },
});
