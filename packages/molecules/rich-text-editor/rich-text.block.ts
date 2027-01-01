// Converted from rich-text.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, spacing, type } = tokens;
export const richText = defineBlock("BHT__RichText", {
  color: color.onSurface,
  fontFamily: type.bodyLarge.font,
  fontSize: type.bodyLarge.size,
  fontWeight: type.bodyLarge.weight,
  lineHeight: type.bodyLarge.lineHeight,
  letterSpacing: type.bodyLarge.tracking,
  // Native draws the prose from elements of its own (the web styles the stored markup's tags with `web`), so
  // the children below are native only: they carry no web rule.
  children: {
    heading2: {
      native: {
        marginTop: spacing[4],
        fontFamily: type.headlineSmall.font,
        fontSize: type.headlineSmall.size,
        fontWeight: type.headlineSmall.weight,
        lineHeight: type.headlineSmall.lineHeight,
        letterSpacing: type.headlineSmall.tracking,
      },
    },
    heading3: {
      native: {
        fontFamily: type.titleLarge.font,
        fontSize: type.titleLarge.size,
        fontWeight: type.titleLarge.weight,
        lineHeight: type.titleLarge.lineHeight,
        letterSpacing: type.titleLarge.tracking,
      },
    },
    paragraph: {},
    paragraphQuote: { native: { color: color.onSurfaceVariant } },
    paragraphDone: {
      native: {
        color: color.onSurfaceVariant,
        textDecorationLine: "line-through",
      },
    },
    strong: { native: { fontWeight: "700" } },
    em: { native: { fontStyle: "italic" } },
    link: {
      native: { color: color.secondary, textDecorationLine: "underline" },
    },
    list: { native: { gap: spacing[2] } },
    item: { native: { flexDirection: "row", gap: spacing[2] } },
    marker: { native: { minWidth: spacing[6] } },
    itemBody: { native: { flex: 1, gap: spacing[2] } },
    quote: {
      native: {
        gap: spacing[2],
        borderLeftWidth: 4,
        borderLeftColor: color.tertiary,
        paddingLeft: spacing[4],
      },
    },
    image: {
      native: {
        width: "100%",
        aspectRatio: 3 / 2,
        borderRadius: shape.cornerSmall,
      },
    },
  },
  native: { gap: spacing[4] },
  // Native only: the frame of an image takes the ratio of its stored size, the nearest of these (3 to 2 is the base).
  variants: {
    ratio_1_1: { children: { image: { native: { aspectRatio: 1 } } } },
    ratio_4_3: { children: { image: { native: { aspectRatio: 4 / 3 } } } },
    ratio_16_9: { children: { image: { native: { aspectRatio: 16 / 9 } } } },
    ratio_3_4: { children: { image: { native: { aspectRatio: 3 / 4 } } } },
    ratio_2_3: { children: { image: { native: { aspectRatio: 2 / 3 } } } },
    ratio_9_16: { children: { image: { native: { aspectRatio: 9 / 16 } } } },
  },
  media: {
    print: {
      web: {
        colorScheme: "light",
        color: "CanvasText",
        background: "Canvas",
        orphans: 3,
        widows: 3,
        "& h2": { color: "CanvasText", breakAfter: "avoid" },
        "& h3": { color: "CanvasText", breakAfter: "avoid" },
        "& li": { breakInside: "avoid" },
        "& blockquote": {
          breakInside: "avoid",
          borderInlineStartColor: "CanvasText",
          color: "CanvasText",
        },
        "& img": {
          breakInside: "avoid",
          maxBlockSize: "8cm",
          inlineSize: "auto",
          blockSize: "auto",
          maxInlineSize: "100%",
        },
        "& a": { color: "CanvasText" },
        "& a::after": {
          content: '" (" attr(href) ")"',
          fontSize: "0.875em",
          overflowWrap: "anywhere",
        },
      },
    },
  },
  web: {
    display: "flow-root",
    overflowWrap: "break-word",
    "& > *": { marginBlock: css`0 ${spacing[4]}` },
    "& > :last-child": { marginBlockEnd: 0 },
    "& h2": {
      marginBlockStart: spacing[8],
      fontFamily: type.headlineSmall.font,
      fontSize: type.headlineSmall.size,
      fontWeight: type.headlineSmall.weight,
      lineHeight: type.headlineSmall.lineHeight,
      letterSpacing: type.headlineSmall.tracking,
    },
    "& h3": {
      marginBlockStart: spacing[4],
      fontFamily: type.titleLarge.font,
      fontSize: type.titleLarge.size,
      fontWeight: type.titleLarge.weight,
      lineHeight: type.titleLarge.lineHeight,
      letterSpacing: type.titleLarge.tracking,
    },
    "& > :first-child": { marginBlockStart: 0 },
    "& strong": { fontWeight: "700" },
    "& em": { fontStyle: "italic" },
    "& ul": { paddingInlineStart: spacing[6], listStyle: "disc" },
    "& ol": { paddingInlineStart: spacing[6], listStyle: "decimal" },
    "& li > p": { margin: 0 },
    "& ul[data-type=taskList]": { paddingInlineStart: 0, listStyle: "none" },
    "& ul[data-type=taskList] > li": {
      display: "flex",
      alignItems: "flex-start",
      gap: spacing[3],
    },
    "& ul[data-type=taskList] > li > label": {
      display: "flex",
      flexShrink: 0,
      alignItems: "center",
      minBlockSize: "1.5rem",
    },
    "& ul[data-type=taskList] > li > label > span": {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clip: "rect(0, 0, 0, 0)",
      whiteSpace: "nowrap",
    },
    "& ul[data-type=taskList] > li > label > input": {
      inlineSize: "1.25rem",
      blockSize: "1.25rem",
      margin: 0,
      accentColor: color.primary,
    },
    "& ul[data-type=taskList] > li > label > input:focus-visible": {
      outline: css`3px solid ${color.primary}`,
      outlineOffset: "2px",
    },
    "& ul[data-type=taskList] > li > div": { flex: 1, minInlineSize: 0 },
    "& ul[data-type=taskList] > li > div > p": { margin: 0 },
    "& ul[data-type=taskList] > li:has(> label > input:checked) > div": {
      color: color.onSurfaceVariant,
      textDecoration: "line-through",
    },
    "& a": {
      color: color.secondary,
      textDecoration: "underline",
      textUnderlineOffset: "0.15em",
    },
    "& blockquote": {
      borderInlineStart: css`4px solid ${color.tertiary}`,
      paddingInlineStart: spacing[4],
      color: color.onSurfaceVariant,
    },
    "& blockquote > p": { margin: 0 },
    "& img": {
      display: "block",
      maxInlineSize: "100%",
      blockSize: "auto",
      borderRadius: shape.cornerSmall,
    },
  },
});
