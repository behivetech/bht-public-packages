// Converted from gallery-thumbnail.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const galleryThumbnail = defineBlock("BHT__GalleryThumbnail", {
  padding: 0,
  // How many grid rows the tile spans, which the component sets at run time from the image's ratio (web only).
  vars: { span: "gallery-thumbnail-span" },
  // half the gap between tiles on every side: native has no grid gap to share
  native: { padding: spacing[1] },
  children: {
    // `blocks.a11y.notText` lists this node: the button draws no text of its own (it holds the image), and the
    // failed-image text belongs to `unavailable`; its `color` only reaches that child by inheritance.
    button: {
      position: "relative",
      width: "100%",
      height: "100%",
      margin: 0,
      padding: 0,
      borderRadius: shape.cornerMedium,
      overflow: "hidden",
      // a square tile: native does not size a tile from its image's ratio
      native: { aspectRatio: 1, height: "auto" },
      // the `button` element gives the role on the web (an implicit role, so no attribute is written); native
      // takes it from here
      a11y: { role: "button" },
      states: {
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 2,
        },
        hover: {
          web: { boxShadow: "0 0 24px var(--brand-glow-violet, transparent)" },
          pseudo: { after: { opacity: state.hoverOpacity } },
        },
      },
      web: {
        display: "block",
        border: 0,
        background: "none",
        color: "inherit",
        cursor: "pointer",
        transition: css`box-shadow ${motion.durationShort4} ${motion.easingStandard}`,
      },
      pseudo: {
        after: {
          inset: 0,
          opacity: 0,
          web: {
            content: '""',
            position: "absolute",
            background: color.onSurface,
            pointerEvents: "none",
          },
        },
      },
    },
    media: {
      position: "relative",
      height: "100%",
      backgroundColor: color.surfaceContainerHigh,
      web: {
        display: "block",
      },
    },
    // The image over the whole tile. On the web the gallery puts this class on the element `renderImage` returns, so
    // the image an app draws fills the tile; native draws its own image with it.
    image: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      web: { objectFit: "cover" },
    },
    // native only: the text of `unavailable`, which is a `View` there and so passes no text properties on
    unavailableLabel: {
      native: {
        color: color.onSurfaceVariant,
        fontFamily: type.bodyMedium.font,
        fontSize: type.bodyMedium.size,
        lineHeight: type.bodyMedium.lineHeight,
        textAlign: "center",
      },
    },
    unavailable: {
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing[2],
      // room at the tile's edges, so the label of a small tile wraps inside it and does not run edge to edge
      padding: spacing[2],
      backgroundColor: color.surfaceContainer,
      color: color.onSurfaceVariant,
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      lineHeight: type.bodyMedium.lineHeight,
      textAlign: "center",
    },
  },
  variants: {
    // native only: the tile's share of the row, from the column count
    cols_1: { native: { width: "100%" } },
    cols_2: { native: { width: "50%" } },
    cols_3: { native: { width: "33.3333%" } },
    cols_4: { native: { width: "25%" } },
    cols_5: { native: { width: "20%" } },
    cols_6: { native: { width: "16.6667%" } },
    cols_7: { native: { width: "14.2857%" } },
    cols_8: { native: { width: "12.5%" } },
  },
  web: {
    margin: "0 0 var(--gallery-gap)",
    listStyle: "none",
    gridRowEnd: "span var(--gallery-thumbnail-span)",
  },
});
