// Converted from print-document.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, shape, spacing, type } = tokens;
export const printDocument = defineBlock("BHT__PrintDocument", {
  // the text on the sheets, which are drawn in the scheme of the device on native
  native: { color: color.onSurface },
  children: {
    // Native only: a cover given as a string is the document's title, a heading larger than the contents
    // heading and the section titles (on the web the cover is your own markup, such as an `h1`).
    title: {
      native: {
        fontFamily: type.displaySmall.font,
        fontSize: type.displaySmall.size,
        fontWeight: type.displaySmall.weight,
        lineHeight: type.displaySmall.lineHeight,
      },
    },
    // native only: the text a section's `content` gives as a string
    body: {
      native: {
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        lineHeight: type.bodyLarge.lineHeight,
      },
    },
    cover: {
      width: "100%",
      maxWidth: "51rem",
      padding: [spacing[12], spacing[8]],
      margin: [0, "auto", spacing[8]],
      fontFamily: type.bodyFont,
      borderRadius: shape.cornerSmall,
      media: {
        print: {
          padding: 0,
          margin: 0,
          borderRadius: 0,
          boxShadow: "none",
          web: { maxWidth: "none" },
        },
      },
      native: { backgroundColor: color.surface },
      web: {
        boxSizing: "border-box",
        colorScheme: "light",
        "--md-sys-color-on-surface": "CanvasText",
        "--md-sys-color-on-surface-variant":
          "color-mix(in srgb, CanvasText 75%, Canvas)",
        "--md-sys-color-secondary": "LinkText",
        "--md-sys-color-tertiary": "GrayText",
        color: "CanvasText",
        background: "Canvas",
        boxShadow: elevation.level2,
        page: "print-document-cover",
        breakAfter: "page",
      },
    },
    toc: {
      width: "100%",
      maxWidth: "51rem",
      padding: [spacing[12], spacing[8]],
      margin: [0, "auto", spacing[8]],
      fontFamily: type.bodyFont,
      borderRadius: shape.cornerSmall,
      media: {
        print: {
          padding: 0,
          margin: 0,
          borderRadius: 0,
          boxShadow: "none",
          web: { maxWidth: "none" },
        },
      },
      native: { backgroundColor: color.surface },
      web: {
        boxSizing: "border-box",
        colorScheme: "light",
        "--md-sys-color-on-surface": "CanvasText",
        "--md-sys-color-on-surface-variant":
          "color-mix(in srgb, CanvasText 75%, Canvas)",
        "--md-sys-color-secondary": "LinkText",
        "--md-sys-color-tertiary": "GrayText",
        color: "CanvasText",
        background: "Canvas",
        boxShadow: elevation.level2,
        breakBefore: "page",
      },
    },
    tocHeading: {
      margin: [0, 0, spacing[6]],
      fontFamily: type.headlineLarge.font,
      fontSize: type.headlineLarge.size,
      fontWeight: type.headlineLarge.weight,
      lineHeight: type.headlineLarge.lineHeight,
      web: { color: "inherit", breakAfter: "avoid" },
    },
    sectionTitle: {
      margin: [0, 0, spacing[6]],
      fontFamily: type.headlineLarge.font,
      fontSize: type.headlineLarge.size,
      fontWeight: type.headlineLarge.weight,
      lineHeight: type.headlineLarge.lineHeight,
      web: { color: "inherit", breakAfter: "avoid" },
    },
    tocList: {
      display: "flex",
      flexDirection: "column",
      gap: spacing[3],
      padding: 0,
      margin: 0,
      web: { listStylePosition: "inside", listStyleType: "decimal" },
      // the entries carry their own room on native (see `tocLink`)
      native: { gap: 0 },
    },
    tocItem: {
      fontSize: type.titleMedium.size,
      lineHeight: type.titleMedium.lineHeight,
    },
    tocLink: {
      textDecorationLine: "none",
      // the anchor gives the role on the web (an implicit role, so no attribute is written); native takes it from here
      a11y: { role: "link" },
      // Native: an entry is a press target, so it is 44 dp tall: one line of its type (24 dp) and 10 dp of
      // padding above and below (a block's `hitSlop` is the root's alone). The list's gap is taken out to match.
      native: {
        fontSize: type.titleMedium.size,
        lineHeight: type.titleMedium.lineHeight,
        paddingBlock: "0.625rem",
        minHeight: "2.75rem",
      },
      states: {
        hover: { textDecorationLine: "underline" },
        // The registry's focus ring is primary, which a sheet does not redefine: a dark scheme's light primary
        // would not show on the white sheet. This ring stays `secondary`, the system's `LinkText` on a sheet.
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.secondary,
          outlineOffset: 2,
          textDecorationLine: "underline",
        },
      },
      web: {
        color: "inherit",
        // An entry is a line of text, about 19 px of it to click: the hit area makes it 24 px (WCAG 2.5.8), drawing
        // nothing, on the screen and on paper.
        position: "relative",
      },
      pseudo: {
        before: {
          height: "100%",
          minHeight: "1.5rem",
          web: {
            content: '""',
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            translate: "0 -50%",
          },
        },
      },
    },
    section: {
      width: "100%",
      maxWidth: "51rem",
      padding: [spacing[12], spacing[8]],
      margin: [0, "auto", spacing[8]],
      fontFamily: type.bodyFont,
      borderRadius: shape.cornerSmall,
      media: {
        print: {
          padding: 0,
          margin: 0,
          borderRadius: 0,
          boxShadow: "none",
          web: { maxWidth: "none" },
        },
      },
      native: { backgroundColor: color.surface },
      web: {
        boxSizing: "border-box",
        colorScheme: "light",
        "--md-sys-color-on-surface": "CanvasText",
        "--md-sys-color-on-surface-variant":
          "color-mix(in srgb, CanvasText 75%, Canvas)",
        "--md-sys-color-secondary": "LinkText",
        "--md-sys-color-tertiary": "GrayText",
        color: "CanvasText",
        background: "Canvas",
        boxShadow: elevation.level2,
        breakBefore: "page",
      },
    },
  },
  web: {
    display: "block",
    page: "print-document",
    "@page print-document": {
      size: "letter",
      margin: "0.917in 0.5in 0.5in",
      "@top-left": {
        content: 'var(--print-document-running-title, "")',
        fontFamily: type.bodyFont,
        fontSize: type.bodySmall.size,
        color: "GrayText",
      },
    },
    "@page print-document-cover": { size: "letter", margin: "0.5in" },
  },
});
