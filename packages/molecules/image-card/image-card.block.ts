// Converted from image-card.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, spacing, state, type } = tokens;
export const imageCard = defineBlock("BHT__ImageCard", {
  position: "relative",
  overflow: "hidden",
  children: {
    // the card fills a grid cell on the web; on native a percentage height inside a ScrollView is measured
    // against the scroll content, which grows with it, so the scroll range grew without end
    content: {
      display: "flex",
      flexDirection: "column",
      web: { height: "100%" },
    },
    body: {
      display: "flex",
      flex: 1,
      flexDirection: "column",
      padding: spacing[4],
      web: { textAlign: "start" },
    },
    title: {
      margin: 0,
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      color: color.onSurface,
      web: {
        overflowWrap: "anywhere",
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "2",
        lineClamp: "2",
        overflow: "hidden",
      },
    },
    subtitle: {
      margin: [spacing[1], 0, 0],
      fontFamily: type.bodyMedium.font,
      fontSize: type.bodyMedium.size,
      lineHeight: type.bodyMedium.lineHeight,
      letterSpacing: type.bodyMedium.tracking,
      color: color.onSurfaceVariant,
      overflow: "hidden",
      web: {
        display: "-webkit-box",
        "-webkit-box-orient": "vertical",
        "-webkit-line-clamp": "1",
        lineClamp: "1",
      },
    },
    meta: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing[2],
      marginTop: "auto",
      paddingTop: spacing[3],
      // Native only: a `meta` given as text is drawn in a `Text`, and React Native has no inheritance, so the row
      // carries the color and the body type the card and the page give it on the web. A `View` ignores them.
      native: {
        color: color.onSurface,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
    // `color: inherit` is no color of its own to measure: it only keeps the anchor from taking the browser's link
    // color, and the text inside is the title's and subtitle's, each measured on its own node. The `::after` layer
    // is a state tint through `onSurface`, not text. So the package declares the link `notText`.
    link: {
      textDecorationLine: "none",
      web: {
        color: "inherit",
        outline: "none",
      },
      // The layer over the card, in the text color, that the pointer and the keyboard tint.
      states: {
        hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
        // the ring is drawn on a layer over the card, so the card's overflow does not clip it
        focusVisible: {
          pseudo: {
            after: { opacity: state.focusOpacity },
            before: {
              outlineWidth: 3,
              outlineStyle: "solid",
              outlineColor: color.primary,
              outlineOffset: -3,
            },
          },
        },
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
      pseudo: {
        after: {
          opacity: 0,
          web: {
            content: '""',
            position: "absolute",
            inset: 0,
            background: color.onSurface,
            transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
          },
        },
        before: {
          web: {
            content: '""',
            position: "absolute",
            inset: 0,
            zIndex: 1,
            pointerEvents: "none",
          },
        },
      },
    },
  },
  variants: {
    linked: {
      states: {
        hover: {
          web: { boxShadow: "0 0 24px var(--brand-glow-violet, transparent)" },
        },
      },
    },
  },
  web: {
    height: "100%",
    display: "grid",
    gridTemplateRows: "minmax(0, 1fr)",
    transition: css`box-shadow ${motion.durationShort2} ${motion.easingStandard}`,
  },
});
