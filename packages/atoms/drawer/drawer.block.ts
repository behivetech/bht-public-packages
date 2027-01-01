// Converted from drawer.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, elevation, shape, spacing, type } = tokens;
export const drawer = defineBlock("BHT__Drawer", {
  children: {
    backdrop: {
      inset: 0,
      web: {
        position: "fixed",
        background: "var(--color-overlay)",
        zIndex: "var(--z-modal, 400)",
      },
      // Native has no fixed layer: the scrim fills the root, which fills the screen.
      native: {
        position: "absolute",
        backgroundColor: color.scrim,
        opacity: 0.5,
      },
    },
    panel: {
      boxShadow: elevation.level1,
      web: {
        "--card-background": color.surfaceContainerLow,
        "--card-radius": shape.cornerLarge,
      },
      // The web's `Card` draws the panel; native draws it here.
      native: {
        backgroundColor: color.surfaceContainerLow,
        overflow: "hidden",
      },
    },
    // Native only: the header, the icon and the title beside the close control (the web's `Card` draws these).
    header: {
      native: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: "4rem",
        paddingLeft: spacing[6],
        paddingRight: spacing[4],
      },
    },
    heading: {
      native: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        gap: spacing[2],
      },
    },
    title: {
      native: {
        color: color.onSurface,
        flexShrink: 1,
        fontFamily: type.titleMedium.font,
        fontSize: type.titleMedium.size,
        fontWeight: type.titleMedium.weight,
        lineHeight: type.titleMedium.lineHeight,
        letterSpacing: type.titleMedium.tracking,
      },
    },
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
    body: {},
    // Native only: text given straight to the drawer as its content. React Native has no inheritance, so the
    // renderer draws it in a `Text` of its own, in the on-surface color and the body type a page gives the
    // drawer on the web. It writes no CSS.
    bodyText: {
      native: {
        color: color.onSurface,
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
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
    placementRight: {
      top: 0,
      right: 0,
      children: {
        panel: {
          height: "100%",
          web: { width: "min(20rem, 90vw)", "--card-radius": 0 },
          native: { width: "90%", maxWidth: "20rem" },
        },
      },
      web: { position: "fixed", height: "100vh" },
      native: { alignItems: "flex-end" },
    },
    placementLeft: {
      top: 0,
      left: 0,
      children: {
        panel: {
          height: "100%",
          web: { width: "min(20rem, 90vw)", "--card-radius": 0 },
          native: { width: "90%", maxWidth: "20rem" },
        },
      },
      web: { position: "fixed", height: "100vh" },
      native: { alignItems: "flex-start" },
    },
    placementTop: {
      left: 0,
      top: 0,
      children: {
        panel: {
          width: "100%",
          web: { maxHeight: "min(20rem, 90vh)", "--card-radius": 0 },
          native: { maxHeight: "20rem" },
        },
      },
      web: { position: "fixed", width: "100vw" },
      native: { justifyContent: "flex-start" },
    },
    placementBottom: {
      left: 0,
      bottom: 0,
      children: {
        panel: {
          width: "100%",
          web: { maxHeight: "min(20rem, 90vh)", "--card-radius": 0 },
          native: { maxHeight: "20rem" },
        },
      },
      web: { position: "fixed", width: "100vw" },
      native: { justifyContent: "flex-end" },
    },
    // Native only: the web's `Card` pads the body by its own `padding` prop, and lines its header up with it.
    // Here the header's left padding is the body's, and its right one is 8 dp less, because the close control's
    // 44 dp target holds a 24 dp glyph, which then ends where the content does.
    paddingNone: {},
    paddingSm: {
      children: {
        body: { native: { padding: spacing[3] } },
        header: {
          native: { paddingLeft: spacing[3], paddingRight: spacing[1] },
        },
      },
    },
    paddingMd: {
      children: {
        body: { native: { padding: spacing[5] } },
        header: {
          native: { paddingLeft: spacing[5], paddingRight: spacing[3] },
        },
      },
    },
    paddingLg: {
      children: {
        body: { native: { padding: spacing[8] } },
        header: {
          native: { paddingLeft: spacing[8], paddingRight: spacing[6] },
        },
      },
    },
  },
  web: { zIndex: "var(--z-modal, 400)" },
  // Native: the root is the whole screen, and the placement says which edge the panel sits on.
  native: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
});
