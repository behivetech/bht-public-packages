// GENERATED from gallery-lightbox-stage.block.ts by @behivetech/blocks.builder. Do not edit by hand: run `pnpm block:build`.
import { createNativeBlock as __bhtCreateNativeBlock } from "@behivetech/blocks.core/native";
import { StyleSheet as __bhtStyleSheet } from "react-native";
import type { galleryLightboxStage as __bht0_source } from "./gallery-lightbox-stage.block";

// Entries that read no color token are one object in both schemes.
const __bht0_shared = __bhtStyleSheet.create({
  root: {
    position: "relative",
    minWidth: 0,
    minHeight: 0,
    overflow: "hidden",
    flex: 1,
  },
  __track: { position: "relative", width: "100%", height: "100%" },
  __image: { position: "relative", width: "100%", height: "100%" },
  __placeholder: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  __bitmap: {
    width: "100%",
    height: "100%",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  __spinner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
  },
});
const __bht0_light = __bhtStyleSheet.create({
  __placeholderFill: {
    width: "100%",
    height: "100%",
    backgroundColor: "#e8e8e8",
  },
  __failedLabel: {
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  __failed: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: 8,
    columnGap: 8,
    height: "100%",
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#474747",
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
});
const __bht0_dark = __bhtStyleSheet.create({
  __placeholderFill: {
    width: "100%",
    height: "100%",
    backgroundColor: "#2a2a2a",
  },
  __failedLabel: {
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  __failed: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    rowGap: 8,
    columnGap: 8,
    height: "100%",
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    color: "#c6c6c6",
    fontFamily: "Inter",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
});
export const galleryLightboxStage: typeof __bht0_source =
  __bhtCreateNativeBlock<typeof __bht0_source>("BHT__GalleryLightboxStage", {
    structure: {
      children: {
        track: {},
        image: {},
        placeholder: {},
        placeholderFill: {},
        bitmap: {},
        spinner: {},
        failedLabel: {},
        failed: {},
      },
    },
    sheets: {
      light: { ...__bht0_shared, ...__bht0_light },
      dark: { ...__bht0_shared, ...__bht0_dark },
    },
    plan: {
      root: [{ key: "root" }],
      children: {
        track: [{ key: "__track" }],
        image: [{ key: "__image" }],
        placeholder: [{ key: "__placeholder" }],
        placeholderFill: [{ key: "__placeholderFill" }],
        bitmap: [{ key: "__bitmap" }],
        spinner: [{ key: "__spinner" }],
        failedLabel: [{ key: "__failedLabel" }],
        failed: [{ key: "__failed" }],
      },
    },
    tokens: {
      __placeholderFill: {
        backgroundColor: "md-sys-color-surface-container-high",
      },
      __failedLabel: { color: "md-sys-color-on-surface-variant" },
      __failed: { color: "md-sys-color-on-surface-variant" },
    },
  });
