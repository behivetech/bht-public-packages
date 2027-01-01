// GENERATED from gallery-lightbox.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { galleryLightbox as __bht0_source } from "./gallery-lightbox.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  "root@md": { paddingLeft: 24, paddingRight: 24 },
  __previous: { alignSelf: "center" },
  __next: { alignSelf: "center" },
  __caption: {
    maxWidth: 720,
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  __pages: { flex: 1, minHeight: 0 },
  __steps: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  __visuallyHidden: {
    position: "absolute",
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    overflow: "hidden",
    width: 1,
    height: 1,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  root: {
    flex: 1,
    rowGap: 16,
    columnGap: 16,
    minHeight: 0,
    paddingTop: 0,
    paddingRight: 16,
    paddingBottom: 24,
    paddingLeft: 16,
    color: "#1b1b1b",
  },
  "root~text": { color: "#1b1b1b" },
});
const __bht0_dark = __bhtStyleSheet.create({
  root: {
    flex: 1,
    rowGap: 16,
    columnGap: 16,
    minHeight: 0,
    paddingTop: 0,
    paddingRight: 16,
    paddingBottom: 24,
    paddingLeft: 16,
    color: "#e2e2e2",
  },
  "root~text": { color: "#e2e2e2" },
});
export const galleryLightbox: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__GalleryLightbox", {
  structure: {
    children: {
      previous: {},
      next: {},
      caption: {},
      pages: {},
      steps: {},
      visuallyHidden: {},
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }, { key: "root@md", when: { media: "md" } }],
    children: {
      previous: [{ key: "root~text" }, { key: "__previous" }],
      next: [{ key: "root~text" }, { key: "__next" }],
      caption: [{ key: "root~text" }, { key: "__caption" }],
      pages: [{ key: "root~text" }, { key: "__pages" }],
      steps: [{ key: "root~text" }, { key: "__steps" }],
      visuallyHidden: [{ key: "root~text" }, { key: "__visuallyHidden" }],
    },
  },
  tokens: {
    root: { color: "md-sys-color-on-surface" },
    "root~text": { color: "md-sys-color-on-surface" },
  },
});
