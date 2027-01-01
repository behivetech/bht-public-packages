// GENERATED from qr-code.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { qrCode as __bht0_source } from "./qr-code.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: { flexShrink: 0, maxWidth: "100%" },
});
const __bht0_light = __bhtStyleSheet.create({ __error: { color: "#ba1a1a" } });
const __bht0_dark = __bhtStyleSheet.create({ __error: { color: "#ffb4ab" } });
export const qrCode: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__QrCode", {
  structure: {
    children: { plate: {}, modules: {}, error: {} },
    variants: { invalid: { a11y: { invalid: true }, children: {} } },
  },
  sheets: {
    light: { ...__bht0_shared, ...__bht0_light },
    dark: { ...__bht0_shared, ...__bht0_dark },
  },
  plan: {
    root: [{ key: "root" }],
    children: { plate: [], modules: [], error: [{ key: "__error" }] },
  },
  tokens: { __error: { color: "md-sys-color-error" } },
});
