// GENERATED from qr-card.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { qrCard as __bht0_source } from "./qr-card.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { width: "100%", maxWidth: 384 },
  __content: {
    display: "flex",
    flexDirection: "column",
    rowGap: 12,
    columnGap: 12,
    textAlign: "center",
  },
  __code: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: 12,
    columnGap: 12,
  },
  __qr: { maxWidth: "100%" },
  "--compact__content": { rowGap: 8, columnGap: 8 },
  "--compact__title": {
    fontSize: 22,
    fontWeight: "400",
    lineHeight: 28,
    letterSpacing: 0,
  },
  "--compact__description": {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2506,
  },
  "--compact__url": { fontSize: 14, lineHeight: 20, letterSpacing: 0.2506 },
});
const __bht0_light = __bhtStyleSheet.create({
  __top: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#474747",
  },
  __title: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 24,
    fontWeight: "400",
    lineHeight: 32,
    letterSpacing: 0,
    color: "#1b1b1b",
  },
  __description: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.5008,
    color: "#474747",
  },
  __url: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#1b1b1b",
  },
  __footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#c6c6c6",
    borderStyle: "solid",
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#474747",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __top: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0.0994,
    color: "#c6c6c6",
  },
  __title: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 24,
    fontWeight: "400",
    lineHeight: 32,
    letterSpacing: 0,
    color: "#e2e2e2",
  },
  __description: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.5008,
    color: "#c6c6c6",
  },
  __url: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
    color: "#e2e2e2",
  },
  __footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#474747",
    borderStyle: "solid",
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3996,
    color: "#c6c6c6",
  },
});
export const qrCard: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__QrCard", {
  structure: {
    children: {
      content: {},
      top: {},
      title: {},
      description: {},
      code: {},
      qr: {},
      url: {},
      footer: {},
    },
    variants: {
      compact: {
        children: { content: {}, title: {}, description: {}, url: {} },
      },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: {
      content: [
        { key: "__content" },
        { key: "--compact__content", when: { variant: "compact" } },
      ],
      top: [{ key: "__top" }],
      title: [
        { key: "__title" },
        { key: "--compact__title", when: { variant: "compact" } },
      ],
      description: [
        { key: "__description" },
        { key: "--compact__description", when: { variant: "compact" } },
      ],
      code: [{ key: "__code" }],
      qr: [{ key: "__qr" }],
      url: [
        { key: "__url" },
        { key: "--compact__url", when: { variant: "compact" } },
      ],
      footer: [{ key: "__footer" }],
    },
  },
  tokens: {
    __top: { color: "md-sys-color-on-surface-variant" },
    __title: { color: "md-sys-color-on-surface" },
    __description: { color: "md-sys-color-on-surface-variant" },
    __url: { color: "md-sys-color-on-surface" },
    __footer: {
      borderTopColor: "md-sys-color-outline-variant",
      color: "md-sys-color-on-surface-variant",
    },
  },
});
