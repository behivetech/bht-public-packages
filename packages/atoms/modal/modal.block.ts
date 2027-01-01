// Converted from modal.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, shape, spacing, type } = tokens;
export const modal = defineBlock("BHT__Modal", {
  top: "50%",
  left: "50%",
  children: {
    backdrop: {
      inset: 0,
      web: {
        position: "fixed",
        background: "var(--color-overlay)",
        zIndex: "var(--z-modal, 400)",
      },
      // Native has no fixed layer: the scrim fills the root, which fills the screen inside the `Modal`.
      native: {
        position: "absolute",
        backgroundColor: color.scrim,
        opacity: 0.5,
      },
    },
    panel: {
      boxShadow: elevation.level3,
      web: {
        "--card-background": color.surfaceContainerHigh,
        "--card-radius": shape.cornerExtraLarge,
        "--card-border": "none",
        width: "min(37.5rem, 90vw)",
        maxHeight: "70dvh",
      },
      // The web's `Card` draws the panel; native draws it here.
      native: {
        width: "90%",
        maxWidth: "37.5rem",
        maxHeight: "70%",
        backgroundColor: color.surfaceContainerHigh,
        borderRadius: shape.cornerExtraLarge,
        overflow: "hidden",
      },
    },
    topBar: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: "4rem",
      web: {
        flex: "none",
        paddingInline: css`
          ${spacing[6]} ${spacing[4]}
        `,
      },
      native: { paddingLeft: spacing[6], paddingRight: spacing[4] },
    },
    topBarTitle: {
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      native: { color: color.onSurface, flexShrink: 1 },
    },
    // Native only: the icon and the title beside the close control (the web's `Card` header draws these).
    heading: {
      native: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        gap: spacing[2],
      },
    },
    // Native only: the close control, 44 dp wide and tall.
    close: {
      native: {
        alignItems: "center",
        justifyContent: "center",
        minWidth: 44,
        minHeight: 44,
        borderRadius: shape.cornerFull,
      },
    },
    closeGlyph: {
      native: { color: color.onSurfaceVariant, fontSize: 24, lineHeight: 28 },
    },
    // Native only: an `icon` given as text (an emoji), which React Native renders only inside a `Text`.
    icon: {
      native: {
        color: color.onSurface,
        fontSize: type.titleMedium.size,
        lineHeight: type.titleMedium.lineHeight,
      },
    },
    stage: { display: "flex", flex: 1, flexDirection: "column", minHeight: 0 },
    content: {},
    // Native only: text given straight to the dialog as its content or its footer. React Native has no
    // inheritance, so the renderer draws it in a `Text` of its own, in the on-surface color and the body type a
    // page gives the dialog on the web. It writes no CSS.
    contentText: {
      native: {
        color: color.onSurface,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
    footer: {
      bottom: 0,
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: spacing[2],
      padding: [spacing[3], spacing[5]],
      backgroundColor: color.surfaceContainerHigh,
      borderTop: [1, "solid", color.outlineVariant],
      web: { position: "sticky" },
    },
    visuallyHiddenTitle: {
      position: "absolute",
      padding: 0,
      overflow: "hidden",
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
  variants: {
    fullscreen: {
      inset: 0,
      display: "flex",
      flexDirection: "column",
      backgroundColor: color.surfaceContainerLowest,
      color: color.onSurface,
      web: { transform: "none" },
      native: { alignItems: "stretch", justifyContent: "flex-start" },
    },
    // No rule of its own: the content keeps the Card's padding of none; the class stays for consumers.
    paddingNone: {},
    // A padded dialog's header starts where its content does. On the web the header is the Card's: with a
    // footer the content carries the padding, so the panel hands the Card the header's left and right padding
    // through its hook (without a footer the Card pads the body itself, and lines its header up). Native draws
    // its own top bar: its left padding is the content's, and its right one is 8 dp less, because the close
    // control's 44 dp target holds a 24 dp glyph, which then ends where the content does.
    paddingSm: {
      children: {
        content: { padding: spacing[3] },
        panel: { web: { "--card-header-padding-inline": spacing[3] } },
        topBar: {
          native: { paddingLeft: spacing[3], paddingRight: spacing[1] },
        },
      },
    },
    paddingMd: {
      children: {
        content: { padding: spacing[5] },
        panel: { web: { "--card-header-padding-inline": spacing[5] } },
        topBar: {
          native: { paddingLeft: spacing[5], paddingRight: spacing[3] },
        },
      },
    },
    paddingLg: {
      children: {
        content: { padding: spacing[8] },
        panel: { web: { "--card-header-padding-inline": spacing[8] } },
        topBar: {
          native: { paddingLeft: spacing[8], paddingRight: spacing[6] },
        },
      },
    },
  },
  web: {
    position: "fixed",
    transform: "translate(-50%, -50%)",
    zIndex: "var(--z-modal, 400)",
  },
  // Native: the root is the whole screen inside the `Modal`, with the panel centered on the scrim.
  native: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
