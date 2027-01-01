// Converted from qr-card.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, spacing, type } = tokens;
// The smallest side a code is drawn at, in rem: `QR_CODE_MIN_SIZE` of `@behivetech/atoms.qr-code` (1 in, the smallest
// size that scans reliably). The spec ties the two together, so a change there fails here.
const QR_MIN_SIDE = "6rem";
export const qrCard = defineBlock("BHT__QrCard", {
  width: "100%",
  maxWidth: "24rem",
  children: {
    content: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[3],
      // web only: the content fills the card's 2/3 box and grows past it when it needs more; on native a percentage
      // height inside a ScrollView grew the scroll range without end
      web: { minHeight: "100%" },
      textAlign: "center",
    },
    // The optional line above the title, such as the organization's name: smaller than the title, one line.
    top: {
      margin: 0,
      fontFamily: type.labelLarge.font,
      fontSize: type.labelLarge.size,
      fontWeight: type.labelLarge.weight,
      lineHeight: type.labelLarge.lineHeight,
      letterSpacing: type.labelLarge.tracking,
      color: color.onSurfaceVariant,
      media: { print: { web: { color: "CanvasText" } } },
      web: {
        overflowWrap: "anywhere",
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "1",
        lineClamp: "1",
        overflow: "hidden",
      },
    },
    title: {
      margin: 0,
      fontFamily: type.headlineSmall.font,
      fontSize: type.headlineSmall.size,
      fontWeight: type.headlineSmall.weight,
      lineHeight: type.headlineSmall.lineHeight,
      letterSpacing: type.headlineSmall.tracking,
      color: color.onSurface,
      media: { print: { web: { color: "CanvasText" } } },
      web: {
        overflowWrap: "anywhere",
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "2",
        lineClamp: "2",
        overflow: "hidden",
      },
    },
    description: {
      margin: 0,
      fontFamily: type.bodyLarge.font,
      fontSize: type.bodyLarge.size,
      lineHeight: type.bodyLarge.lineHeight,
      letterSpacing: type.bodyLarge.tracking,
      color: color.onSurfaceVariant,
      media: { print: { web: { color: "CanvasText" } } },
      web: {
        overflowWrap: "anywhere",
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "3",
        lineClamp: "3",
        overflow: "hidden",
      },
    },
    code: {
      display: "flex",
      flex: 1,
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing[3],
    },
    // A card narrower than the code's size draws it at the card's width, never below `QR_MIN_SIDE`: the card grows
    // taller to hold the code and the printed address instead of shrinking the code until it cannot be scanned.
    qr: { maxWidth: "100%", web: { minWidth: QR_MIN_SIDE } },
    url: {
      margin: 0,
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      color: color.onSurface,
      media: { print: { web: { color: "CanvasText" } } },
      web: {
        overflowWrap: "anywhere",
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "2",
        lineClamp: "2",
        overflow: "hidden",
      },
    },
    footer: {
      paddingTop: spacing[3],
      borderTop: [1, "solid", color.outlineVariant],
      fontFamily: type.bodySmall.font,
      fontSize: type.bodySmall.size,
      lineHeight: type.bodySmall.lineHeight,
      letterSpacing: type.bodySmall.tracking,
      color: color.onSurfaceVariant,
      media: {
        print: {
          web: {
            color: "CanvasText",
            borderTopColor: "color-mix(in srgb, CanvasText 25%, Canvas)",
          },
        },
      },
    },
  },
  media: {
    print: {
      boxShadow: "none",
      web: {
        colorScheme: "light",
        "--card-background": "Canvas",
        "--card-border": "1px solid color-mix(in srgb, CanvasText 25%, Canvas)",
        "--card-radius": 0,
        width: "4in",
        maxWidth: "none",
        height: "6in",
        aspectRatio: "auto",
        color: "CanvasText",
      },
    },
  },
  variants: {
    // The smaller card: 3.5 x 5.25 in on paper, four to a Letter sheet, with smaller type so a title of two lines,
    // a blurb of three, the code and the address still fit in the card's height.
    compact: {
      media: {
        print: { web: { width: "3.5in", height: "5.25in" } },
      },
      children: {
        content: { gap: spacing[2] },
        title: {
          fontSize: type.titleLarge.size,
          fontWeight: type.titleLarge.weight,
          lineHeight: type.titleLarge.lineHeight,
          letterSpacing: type.titleLarge.tracking,
        },
        description: {
          fontSize: type.bodyMedium.size,
          lineHeight: type.bodyMedium.lineHeight,
          letterSpacing: type.bodyMedium.tracking,
        },
        url: {
          fontSize: type.bodyMedium.size,
          lineHeight: type.bodyMedium.lineHeight,
          letterSpacing: type.bodyMedium.tracking,
        },
      },
    },
  },
  web: {
    display: "grid",
    // The 2/3 ratio is the card's smallest box: a row that may grow (not `minmax(0, 1fr)`) lets the content make the
    // card taller than that when the width leaves too little height.
    gridTemplateRows: "1fr",
    aspectRatio: "2/3",
    breakInside: "avoid",
  },
});
