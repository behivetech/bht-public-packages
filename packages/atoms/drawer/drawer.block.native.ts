// GENERATED from drawer.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { drawer as __bht0_source } from "./drawer.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  __header: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
    paddingLeft: 24,
    paddingRight: 16,
  },
  __heading: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    rowGap: 8,
    columnGap: 8,
  },
  __close: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
    borderTopLeftRadius: 9999,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  __visuallyHiddenTitle: {
    position: "absolute",
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    overflow: "hidden",
  },
  "--placementRight": { top: 0, right: 0, alignItems: "flex-end" },
  "--placementRight__panel": { height: "100%", width: "90%", maxWidth: 320 },
  "--placementLeft": { top: 0, left: 0, alignItems: "flex-start" },
  "--placementLeft__panel": { height: "100%", width: "90%", maxWidth: 320 },
  "--placementTop": { left: 0, top: 0, justifyContent: "flex-start" },
  "--placementTop__panel": { width: "100%", maxHeight: 320 },
  "--placementBottom": { left: 0, bottom: 0, justifyContent: "flex-end" },
  "--placementBottom__panel": { width: "100%", maxHeight: 320 },
  "--paddingSm__body": {
    paddingTop: 12,
    paddingRight: 12,
    paddingBottom: 12,
    paddingLeft: 12,
  },
  "--paddingSm__header": { paddingLeft: 12, paddingRight: 4 },
  "--paddingMd__body": {
    paddingTop: 20,
    paddingRight: 20,
    paddingBottom: 20,
    paddingLeft: 20,
  },
  "--paddingMd__header": { paddingLeft: 20, paddingRight: 12 },
  "--paddingLg__body": {
    paddingTop: 32,
    paddingRight: 32,
    paddingBottom: 32,
    paddingLeft: 32,
  },
  "--paddingLg__header": { paddingLeft: 32, paddingRight: 24 },
});
const __bht0_light = __bhtStyleSheet.create({
  __backdrop: {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    position: "absolute",
    backgroundColor: "#000000",
    opacity: 0.5,
  },
  __panel: {
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)",
    backgroundColor: "#f3f3f3",
    overflow: "hidden",
  },
  __title: {
    color: "#1b1b1b",
    flexShrink: 1,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
  },
  __closeGlyph: { color: "#474747", fontSize: 24, lineHeight: 28 },
  __icon: { color: "#1b1b1b", fontSize: 16, lineHeight: 24 },
  __bodyText: {
    color: "#1b1b1b",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __backdrop: {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    position: "absolute",
    backgroundColor: "#000000",
    opacity: 0.5,
  },
  __panel: {
    boxShadow:
      "0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)",
    backgroundColor: "#1b1b1b",
    overflow: "hidden",
  },
  __title: {
    color: "#e2e2e2",
    flexShrink: 1,
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    letterSpacing: 0.1504,
  },
  __closeGlyph: { color: "#c6c6c6", fontSize: 24, lineHeight: 28 },
  __icon: { color: "#e2e2e2", fontSize: 16, lineHeight: 24 },
  __bodyText: {
    color: "#e2e2e2",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
export const drawer: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Drawer", {
  structure: {
    children: {
      backdrop: {},
      panel: {},
      header: {},
      heading: {},
      title: {},
      close: {},
      closeGlyph: {},
      icon: {},
      body: {},
      bodyText: {},
      visuallyHiddenTitle: {},
    },
    variants: {
      placementRight: { children: { panel: {} } },
      placementLeft: { children: { panel: {} } },
      placementTop: { children: { panel: {} } },
      placementBottom: { children: { panel: {} } },
      paddingNone: { children: {} },
      paddingSm: { children: { body: {}, header: {} } },
      paddingMd: { children: { body: {}, header: {} } },
      paddingLg: { children: { body: {}, header: {} } },
    },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [
      { key: "root" },
      { key: "--placementRight", when: { variant: "placementRight" } },
      { key: "--placementLeft", when: { variant: "placementLeft" } },
      { key: "--placementTop", when: { variant: "placementTop" } },
      { key: "--placementBottom", when: { variant: "placementBottom" } },
    ],
    children: {
      backdrop: [{ key: "__backdrop" }],
      panel: [
        { key: "__panel" },
        { key: "--placementRight__panel", when: { variant: "placementRight" } },
        { key: "--placementLeft__panel", when: { variant: "placementLeft" } },
        { key: "--placementTop__panel", when: { variant: "placementTop" } },
        {
          key: "--placementBottom__panel",
          when: { variant: "placementBottom" },
        },
      ],
      header: [
        { key: "__header" },
        { key: "--paddingSm__header", when: { variant: "paddingSm" } },
        { key: "--paddingMd__header", when: { variant: "paddingMd" } },
        { key: "--paddingLg__header", when: { variant: "paddingLg" } },
      ],
      heading: [{ key: "__heading" }],
      title: [{ key: "__title" }],
      close: [{ key: "__close" }],
      closeGlyph: [{ key: "__closeGlyph" }],
      icon: [{ key: "__icon" }],
      body: [
        { key: "--paddingSm__body", when: { variant: "paddingSm" } },
        { key: "--paddingMd__body", when: { variant: "paddingMd" } },
        { key: "--paddingLg__body", when: { variant: "paddingLg" } },
      ],
      bodyText: [{ key: "__bodyText" }],
      visuallyHiddenTitle: [{ key: "__visuallyHiddenTitle" }],
    },
  },
  tokens: {
    __backdrop: { backgroundColor: "md-sys-color-scrim" },
    __panel: { backgroundColor: "md-sys-color-surface-container-low" },
    __title: { color: "md-sys-color-on-surface" },
    __closeGlyph: { color: "md-sys-color-on-surface-variant" },
    __icon: { color: "md-sys-color-on-surface" },
    __bodyText: { color: "md-sys-color-on-surface" },
  },
});
