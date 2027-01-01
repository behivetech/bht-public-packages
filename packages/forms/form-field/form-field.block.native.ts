// GENERATED from form-field.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { formField as __bht0_source } from "./form-field.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { display: "flex", flexDirection: "column", rowGap: 4, columnGap: 4 },
  __labelRow: {
    flexDirection: "row",
    alignItems: "center",
    rowGap: 4,
    columnGap: 4,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __label: {
    flexShrink: 1,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#474747",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 4,
    columnGap: 4,
  },
  __required: { color: "#ba1a1a" },
  __hint: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#474747",
  },
  __error: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#ba1a1a",
  },
  "--error__label": { color: "#ba1a1a" },
});
const __bht0_dark = __bhtStyleSheet.create({
  __label: {
    flexShrink: 1,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#c6c6c6",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    rowGap: 4,
    columnGap: 4,
  },
  __required: { color: "#ffb4ab" },
  __hint: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#c6c6c6",
  },
  __error: {
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#ffb4ab",
  },
  "--error__label": { color: "#ffb4ab" },
});
export const formField: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__FormField", {
  structure: {
    children: { label: {}, labelRow: {}, required: {}, hint: {}, error: {} },
    variants: { error: { children: { label: {} } } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      label: [
        { key: "__label" },
        { key: "--error__label", when: { variant: "error" } },
      ],
      labelRow: [{ key: "__labelRow" }],
      required: [{ key: "__required" }],
      hint: [{ key: "__hint" }],
      error: [{ key: "__error" }],
    },
  },
  tokens: {
    __label: { color: "md-sys-color-on-surface-variant" },
    __required: { color: "md-sys-color-error" },
    __hint: { color: "md-sys-color-on-surface-variant" },
    __error: { color: "md-sys-color-error" },
    "--error__label": { color: "md-sys-color-error" },
  },
});
