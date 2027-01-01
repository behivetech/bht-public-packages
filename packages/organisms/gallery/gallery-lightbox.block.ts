// Converted from gallery-lightbox.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
export const galleryLightbox = defineBlock("BHT__GalleryLightbox", {
  flex: 1,
  gap: spacing[4],
  minHeight: 0,
  padding: [0, spacing[4], spacing[6]],
  color: color.onSurface,
  children: {
    previous: {
      alignSelf: "center",
      web: { gridArea: "previous", justifySelf: "start" },
    },
    next: {
      alignSelf: "center",
      web: { gridArea: "next", justifySelf: "end" },
    },
    caption: {
      maxWidth: "45rem",
      margin: 0,
      fontFamily: type.bodyLarge.font,
      fontSize: type.bodyLarge.size,
      lineHeight: type.bodyLarge.lineHeight,
      textAlign: "center",
      web: { gridArea: "caption", justifySelf: "center" },
    },
    // native only: the horizontal pager of the images, which takes the room the caption and the steps leave
    pages: {
      native: { flex: 1, minHeight: 0 },
    },
    // native only: the row Previous and Next share under the image
    steps: {
      native: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
      },
    },
    visuallyHidden: {
      position: "absolute",
      padding: 0,
      overflow: "hidden",
      native: { width: "0.0625rem", height: "0.0625rem" },
      web: {
        width: "1px",
        height: "1px",
        margin: "-1px",
        clip: "rect(0, 0, 0, 0)",
        whiteSpace: "nowrap",
        border: 0,
      },
    },
  },
  media: {
    md: {
      paddingInline: spacing[6],
      web: {
        gridTemplateAreas: '"previous stage next" "caption caption caption"',
        gridTemplateColumns: "auto minmax(0, 1fr) auto",
        gridTemplateRows: "minmax(0, 1fr) auto",
      },
    },
  },
  web: {
    display: "grid",
    gridTemplateAreas: '"stage stage" "caption caption" "previous next"',
    gridTemplateColumns: "1fr 1fr",
    gridTemplateRows: "minmax(0, 1fr) auto auto",
  },
});
