// GENERATED from toast.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { toast as __bht0_source } from "./toast.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  __viewport: {
    bottom: 16,
    right: 16,
    display: "flex",
    flexDirection: "column",
    rowGap: 8,
    columnGap: 8,
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    position: "absolute",
    left: 16,
  },
});
export const toast: typeof __bht0_source = __bhtCreateNativeBlock<
  typeof __bht0_source
>("BHT__Toast", {
  structure: { children: { viewport: {} } },
  sheets: { light: __bht0_shared, dark: __bht0_shared },
  plan: { root: [], children: { viewport: [{ key: "__viewport" }] } },
});
