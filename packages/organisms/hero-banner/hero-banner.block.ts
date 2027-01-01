// Converted from hero-banner.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
export const heroBanner = defineBlock("BHT__HeroBanner", {
  position: "relative",
  minHeight: "30rem",
  display: "flex",
  alignItems: "center",
  padding: [spacing[16], spacing[8]],
  // behind the image, and what shows without one (no image, or one that failed): the scrim's own color, on the web
  // and on native. The white text over it is checked against this color, and the surface of the light scheme, even
  // under the scrim, left it unreadable (about 3:1)
  backgroundColor: color.scrim,
  // the image URLs only an editor's content knows: the component passes them through `vars`
  vars: {
    image: "hero-banner-image",
    imagePhone: "hero-banner-image-phone",
  },
  children: {
    content: {
      position: "relative",
      zIndex: 1,
      maxWidth: "45rem",
      width: "100%",
      margin: [0, "auto"],
      textAlign: "center",
    },
    headline: {
      fontFamily: type.displayMedium.font,
      fontSize: type.displayMedium.size,
      fontWeight: type.displayMedium.weight,
      lineHeight: type.displayMedium.lineHeight,
      letterSpacing: type.displayMedium.tracking,
      margin: [0, 0, spacing[4]],
      web: { color: "var(--hero-banner-on-image)" },
      native: { color: color.onScrim, textAlign: "center" },
    },
    subtext: {
      fontFamily: type.titleLarge.font,
      fontSize: type.titleLarge.size,
      fontWeight: type.titleLarge.weight,
      lineHeight: type.titleLarge.lineHeight,
      letterSpacing: type.titleLarge.tracking,
      margin: [0, 0, spacing[6]],
      web: {
        color:
          "color-mix(in srgb, var(--hero-banner-on-image) 85%, transparent)",
      },
      native: { color: color.onScrim, opacity: 0.85, textAlign: "center" },
    },
    ctas: {
      display: "flex",
      flexWrap: "wrap",
      gap: spacing[3],
      justifyContent: "center",
    },
    cta: {
      position: "relative",
      padding: [spacing[3], spacing[8]],
      backgroundColor: color.primary,
      color: color.onPrimary,
      fontFamily: type.labelLarge.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.labelLarge.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.labelLarge.tracking,
      borderRadius: shape.cornerFull,
      textDecorationLine: "none",
      // the anchor gives the role on the web (an implicit role, so no attribute is written); native takes it from here
      a11y: { role: "link" },
      // a Text's background is not clipped to its radius on iOS without `overflow`; the height is the padding and
      // one line of the label, said so the build can read the press target (the web's is its `::before` hit area)
      native: { overflow: "hidden", minHeight: "3rem" },
      states: {
        hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
        focusVisible: {
          outlineWidth: 3,
          outlineStyle: "solid",
          outlineColor: color.primary,
          outlineOffset: 2,
          pseudo: { after: { opacity: state.focusOpacity } },
        },
        pressed: { pseudo: { after: { opacity: state.pressedOpacity } } },
      },
      pseudo: {
        // the state layer
        after: {
          opacity: 0,
          web: {
            content: '""',
            position: "absolute",
            inset: 0,
            borderRadius: "inherit",
            background: "currentColor",
            pointerEvents: "none",
            transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
          },
        },
        // the 48 px hit area
        before: {
          height: "100%",
          web: {
            minHeight: "48px",
            content: '""',
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            translate: "0 -50%",
          },
        },
      },
      web: { isolation: "isolate", display: "inline-block" },
    },
    // native only: the background image, a plain `Image` that fills the banner under the scrim and the content
    // (the web draws it as the root's `background-image`)
    image: {
      // The four insets alone stretch the image over the whole banner. A width and height of 100% beside them are
      // read against the banner without its padding, which left the image short on the right and at the bottom.
      native: { position: "absolute", inset: 0 },
    },
    // native only: the scrim the web draws with `::before`
    scrim: {
      native: {
        position: "absolute",
        inset: 0,
        backgroundColor: color.scrim,
        opacity: 0.4,
        pointerEvents: "none",
      },
    },
    ctaSecondary: {
      backgroundColor: "transparent",
      // native draws one element per call-to-action and cannot join two children's styles, so the secondary one
      // carries the primary's shape (padding, radius, type) itself
      native: {
        padding: [spacing[3], spacing[8]],
        borderRadius: shape.cornerFull,
        // the web's 70% `onScrim` outline, resolved (native has no color-mix())
        border: [1, "solid", color.onScrimOutline],
        color: color.onScrim,
        overflow: "hidden",
        fontFamily: type.labelLarge.font,
        fontSize: type.titleMedium.size,
        fontWeight: type.labelLarge.weight,
        lineHeight: type.titleMedium.lineHeight,
        letterSpacing: type.labelLarge.tracking,
        textDecorationLine: "none",
      },
      web: {
        color: "var(--hero-banner-on-image)",
        boxShadow:
          "inset 0 0 0 1px color-mix(in srgb, var(--hero-banner-on-image) 70%, transparent)",
      },
    },
  },
  media: {
    maxSm: {
      web: {
        backgroundImage:
          "var(--hero-banner-image-phone, var(--hero-banner-image))",
      },
    },
  },
  variants: {
    phoneBottom: { media: { maxSm: { alignItems: "flex-end" } } },
    alignLeft: {
      children: {
        content: { textAlign: "left", marginLeft: 0 },
        // native has no inheritance, so the text itself is aligned
        headline: { native: { textAlign: "left" } },
        subtext: { native: { textAlign: "left" } },
        ctas: { justifyContent: "flex-start" },
      },
    },
    alignRight: {
      children: {
        content: { textAlign: "right", marginRight: 0 },
        headline: { native: { textAlign: "right" } },
        subtext: { native: { textAlign: "right" } },
        ctas: { justifyContent: "flex-end" },
      },
    },
    alignCenter: {},
  },
  web: {
    "--hero-banner-on-image": color.onScrim,
    backgroundImage: "var(--hero-banner-image)",
    backgroundSize: "cover",
    backgroundPosition: "center",
  },
  // the scrim the web draws over the image (native draws the `scrim` child)
  pseudo: {
    before: {
      web: {
        content: '""',
        position: "absolute",
        inset: 0,
        background: color.scrim,
        opacity: "var(--hero-banner-scrim-opacity, 0.4)",
      },
    },
  },
});
