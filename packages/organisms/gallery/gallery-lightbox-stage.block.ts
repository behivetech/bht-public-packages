// Converted from gallery-lightbox-stage.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, type } = tokens;
export const galleryLightboxStage = defineBlock("BHT__GalleryLightboxStage", {
  position: "relative",
  minWidth: 0,
  minHeight: 0,
  overflow: "hidden",
  // takes the room the caption and the steps leave
  native: { flex: 1 },
  children: {
    track: {
      position: "relative",
      width: "100%",
      height: "100%",
      media: { reducedMotion: { web: { transition: "none" } } },
      web: {
        transform: "translateX(var(--gallery-drag, 0))",
        transition: css`var(--gallery-drag-transition, transform ${motion.durationShort4} ${motion.easingStandard})`,
      },
    },
    image: {
      position: "relative",
      width: "100%",
      height: "100%",
    },
    placeholder: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      web: { display: "block" },
    },
    placeholderFill: {
      native: {
        width: "100%",
        height: "100%",
        backgroundColor: color.surfaceContainerHigh,
      },
      web: { fill: color.surfaceContainerHigh },
    },
    // The image itself, whole inside the stage. On the web the gallery puts this class on the element `renderImage`
    // returns, so the image an app draws fits the stage.
    bitmap: {
      width: "100%",
      height: "100%",
      borderRadius: shape.cornerSmall,
      web: {
        position: "relative",
        display: "block",
        objectFit: "contain",
        pointerEvents: "none",
      },
    },
    spinner: {
      position: "absolute",
      top: "50%",
      left: "50%",
      // native centers the spinner's own box over the stage instead of offsetting it by half
      native: {
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      },
      web: { transform: "translate(-50%, -50%)" },
    },
    // native only: the text of `failed`, which is a `View` there and so passes no text properties on
    failedLabel: {
      native: {
        color: color.onSurfaceVariant,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        lineHeight: type.bodyLarge.lineHeight,
        textAlign: "center",
      },
    },
    failed: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing[2],
      height: "100%",
      margin: 0,
      color: color.onSurfaceVariant,
      fontFamily: type.bodyLarge.font,
      fontSize: type.bodyLarge.size,
      lineHeight: type.bodyLarge.lineHeight,
      textAlign: "center",
    },
  },
  web: { gridArea: "stage", touchAction: "pan-y", userSelect: "none" },
});
