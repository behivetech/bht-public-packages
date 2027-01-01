// GENERATED from site-footer.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { siteFooter as __bht0_source } from "./site-footer.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root@md": { paddingLeft: 32, paddingRight: 32 },
  __body: {
    display: "flex",
    flexDirection: "column",
    rowGap: 16,
    columnGap: 16,
  },
  "__body@md": {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    rowGap: 24,
    columnGap: 32,
  },
  __lead: {
    display: "flex",
    flexDirection: "column",
    rowGap: 12,
    columnGap: 12,
  },
  "__lead@md": { maxWidth: 320 },
  __group: {
    display: "flex",
    flexDirection: "column",
    rowGap: 4,
    columnGap: 4,
    minWidth: 0,
  },
  __links: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 0,
    columnGap: 4,
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    marginLeft: -12,
    marginRight: -12,
  },
  "__links@md": { flexDirection: "column", alignItems: "flex-start" },
  __item: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    minHeight: 44,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 24,
    columnGap: 24,
    paddingTop: 24,
    paddingRight: 16,
    paddingBottom: 24,
    paddingLeft: 16,
    backgroundColor: "#eeeeee",
    color: "#474747",
  },
  "root~text": { color: "#474747" },
  __heading: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.88,
    textTransform: "uppercase",
  },
  __legal: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#c6c6c6",
    borderStyle: "solid",
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    display: "flex",
    flexDirection: "column",
    rowGap: 24,
    columnGap: 24,
    paddingTop: 24,
    paddingRight: 16,
    paddingBottom: 24,
    paddingLeft: 16,
    backgroundColor: "#1f1f1f",
    color: "#c6c6c6",
  },
  "root~text": { color: "#c6c6c6" },
  __heading: {
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 16,
    letterSpacing: 0.88,
    textTransform: "uppercase",
  },
  __legal: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#474747",
    borderStyle: "solid",
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.3996,
  },
});
export const siteFooter: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__SiteFooter", {
  structure: {
    children: {
      brand: {},
      content: {},
      body: {},
      lead: {},
      group: {},
      heading: {},
      links: {},
      item: {},
      legal: {},
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }, { key: "root@md", when: { media: "md" } }],
    children: {
      brand: [{ key: "root~text" }],
      content: [{ key: "root~text" }],
      body: [
        { key: "root~text" },
        { key: "__body" },
        { key: "__body@md", when: { media: "md" } },
      ],
      lead: [
        { key: "root~text" },
        { key: "__lead" },
        { key: "__lead@md", when: { media: "md" } },
      ],
      group: [{ key: "root~text" }, { key: "__group" }],
      heading: [{ key: "root~text" }, { key: "__heading" }],
      links: [
        { key: "root~text" },
        { key: "__links" },
        { key: "__links@md", when: { media: "md" } },
      ],
      item: [{ key: "root~text" }, { key: "__item" }],
      legal: [{ key: "root~text" }, { key: "__legal" }],
    },
  },
  tokens: {
    root: {
      backgroundColor: "md-sys-color-surface-container",
      color: "md-sys-color-on-surface-variant",
    },
    "root~text": { color: "md-sys-color-on-surface-variant" },
    __heading: { color: "md-sys-color-on-surface-variant" },
    __legal: { borderTopColor: "md-sys-color-outline-variant" },
  },
});
