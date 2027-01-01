// Converted from image-card-media.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color } = tokens;
export const imageCardMedia = defineBlock("BHT__ImageCardMedia", {
  position: "relative",
  overflow: "hidden",
  flexShrink: 0,
  width: "100%",
  backgroundColor: color.surfaceContainerHighest,
  children: {
    // The image the card is given, sized to fill the box: the card adds this node's class to `media` when it is one
    // element (on native, its style).
    image: {
      width: "100%",
      height: "100%",
      web: { display: "block", objectFit: "cover" },
    },
    fallback: {
      position: "absolute",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: color.onSurfaceVariant,
    },
  },
  variants: {
    aspect_4_5: { native: { aspectRatio: 4 / 5 }, web: { aspectRatio: "4/5" } },
    aspect_1_1: { native: { aspectRatio: 1 }, web: { aspectRatio: "1/1" } },
    aspect_3_2: { native: { aspectRatio: 3 / 2 }, web: { aspectRatio: "3/2" } },
  },
});
