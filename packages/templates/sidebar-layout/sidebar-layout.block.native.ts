// GENERATED from sidebar-layout.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { sidebarLayout as __bht0_source } from "./sidebar-layout.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { flexDirection: "row", flex: 1 },
  "root@maxSm": { flexDirection: "column" },
  __side: { width: 220, flexShrink: 0 },
  "__side@maxSm": { width: "100%" },
  __main: { flex: 1 },
  __inner: {
    paddingTop: 32,
    paddingRight: 32,
    paddingBottom: 32,
    paddingLeft: 32,
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __content: { color: "#1b1b1b", backgroundColor: "#f9f9f9", flex: 1 },
  __slotText: {
    color: "#1b1b1b",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __content: { color: "#e2e2e2", backgroundColor: "#131313", flex: 1 },
  __slotText: {
    color: "#e2e2e2",
    fontFamily: "Inter",
    fontSize: 16,
    fontWeight: "400",
    lineHeight: 24,
    letterSpacing: 0.5008,
  },
});
export const sidebarLayout: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__SidebarLayout", {
  structure: {
    children: { side: {}, main: {}, content: {}, inner: {}, slotText: {} },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }, { key: "root@maxSm", when: { media: "maxSm" } }],
    children: {
      side: [
        { key: "__side" },
        { key: "__side@maxSm", when: { media: "maxSm" } },
      ],
      main: [{ key: "__main" }],
      content: [{ key: "__content" }],
      inner: [{ key: "__inner" }],
      slotText: [{ key: "__slotText" }],
    },
  },
  tokens: {
    __content: {
      color: "md-sys-color-on-background",
      backgroundColor: "md-sys-color-background",
    },
    __slotText: { color: "md-sys-color-on-background" },
  },
});
