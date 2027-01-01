// Converted from card.module.scss by `block convert`; this file is the source from here on.
import { css, defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, motion, shape, spacing, state, type } = tokens;
const cardBackground = hook("card-background", color.surface);
const cardRadius = hook("card-radius", shape.cornerMedium);
// The header's left and right padding when the card itself pads nothing: a component that pads the body in a
// child of its own (Modal with a footer) sets it to that padding, so the title starts where the content does.
const cardHeaderPaddingInline = hook("card-header-padding-inline", spacing[6]);
export const card = defineBlock("BHT__Card", {
  backgroundColor: cardBackground,
  color: color.onSurface,
  borderRadius: cardRadius,
  minWidth: 0,
  children: {
    header: {
      paddingBlock: spacing[4],
      paddingInline: cardHeaderPaddingInline,
      // With a padding the header takes the body's, which this card's own root holds in `--card-own-padding`.
      web: {
        paddingInline: css`var(--card-own-padding, ${cardHeaderPaddingInline})`,
      },
      borderBottom: [1, "solid", color.outlineVariant],
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing[4],
    },
    heading: {
      display: "flex",
      alignItems: "center",
      gap: spacing[2],
      minWidth: 0,
    },
    icon: { display: "inline-flex", web: { lineHeight: "1" } },
    title: {
      margin: 0,
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
      color: color.onSurface,
      overflow: "hidden",
      web: { textOverflow: "ellipsis", whiteSpace: "nowrap" },
    },
    action: {
      display: "inline-flex",
      alignItems: "center",
      gap: spacing[2],
      flexShrink: 0,
    },
    bodyPadding: {
      width: "100%",
      padding: 0,
      margin: 0,
      web: {
        // This card's own padding and scroll: its root holds them, so a card in the body never reads its parent's.
        padding: css`var(--card-own-padding, 0)`,
        flex: css`var(--card-own-body-flex, 0 1 auto)`,
        minHeight: css`var(--card-own-body-min-height, auto)`,
        overflowY: css`var(--card-own-body-overflow-y, visible)`,
        display: "block",
        background: "none",
        border: "none",
        font: "inherit",
        color: "inherit",
        textAlign: "inherit",
        overflowWrap: "anywhere",
        // a parent's hooks (Modal, Drawer) are for its own card: a card in the body starts over
        "--card-header-padding-inline": "initial",
        "--card-background": "initial",
        "--card-radius": "initial",
        "--card-border": "initial",
      },
    },
    // Native only: text given straight to the body. React Native has no inheritance, so the renderer draws it in
    // a `Text` of its own, which takes the card's color (the root's text twin) and the body type a page gives
    // the card on the web. It writes no CSS.
    bodyText: {
      native: {
        fontFamily: type.bodyLarge.font,
        fontSize: type.bodyLarge.size,
        fontWeight: type.bodyLarge.weight,
        lineHeight: type.bodyLarge.lineHeight,
        letterSpacing: type.bodyLarge.tracking,
      },
    },
  },
  variants: {
    interactive: {
      overflow: "hidden",
      children: {
        bodyText: { native: { textAlign: "center" } },
        bodyPadding: {
          position: "relative",
          // A tile is a press target: at least 44 by 44, the size WCAG 2.2 and native ask of one.
          minHeight: "2.75rem",
          minWidth: "2.75rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing[2],
          textAlign: "center",
          a11y: { role: "button" },
          states: {
            hover: { pseudo: { after: { opacity: state.hoverOpacity } } },
            focusVisible: {
              outlineWidth: 3,
              outlineStyle: "solid",
              outlineColor: color.primary,
              outlineOffset: -3,
              pseudo: { after: { opacity: state.focusOpacity } },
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
                background: "currentColor",
                pointerEvents: "none",
                transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
              },
            },
          },
          // A scrollable card's body sets the same property to 0 and wins, as it did by source order.
          web: {
            isolation: "isolate",
            cursor: "pointer",
            minHeight: css`var(--card-own-body-min-height, 2.75rem)`,
          },
          // Native: press feedback (the state layer is web-only).
          native: { states: { pressed: { opacity: 0.7 } } },
        },
      },
    },
    // A toggle tile that is on (the `pressed` prop): the selected fill, on the web and on native. The body is the
    // button, so the state is announced there (`aria-pressed`, `selected` on native), not on the card.
    toggledOn: {
      children: {
        bodyPadding: { backgroundColor: color.secondaryContainer },
        bodyText: { native: { color: color.onSecondaryContainer } },
      },
    },
    // A selectable card whose header holds no control: the header passes a click on to the body (the renderers
    // wire it), so it shows the pointer the body does. Native has no pointer.
    headerPressable: {
      children: { header: { web: { cursor: "pointer" } } },
    },
    scrollableBody: {
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      // The web hands the scroll to this card's own body through its root; native has no cascade.
      web: {
        "--card-own-body-flex": "1",
        "--card-own-body-min-height": "0",
        "--card-own-body-overflow-y": "auto",
      },
      children: {
        bodyPadding: { native: { flex: 1, minHeight: 0 } },
      },
    },
    // A padded body starts where the header's title does: the header takes the body's left and right padding.
    // The web holds the padding on the root, so only this card's own body and header read it; native has no cascade.
    paddingSm: {
      web: { "--card-own-padding": spacing[3] },
      children: {
        bodyPadding: { native: { padding: spacing[3] } },
        header: { native: { paddingInline: spacing[3] } },
      },
    },
    paddingMd: {
      web: { "--card-own-padding": spacing[5] },
      children: {
        bodyPadding: { native: { padding: spacing[5] } },
        header: { native: { paddingInline: spacing[5] } },
      },
    },
    paddingLg: {
      web: { "--card-own-padding": spacing[8] },
      children: {
        bodyPadding: { native: { padding: spacing[8] } },
        header: { native: { paddingInline: spacing[8] } },
      },
    },
    // The header keeps its own padding (`--card-header-padding-inline`, 1.5rem unless a parent sets it).
    paddingNone: {},
  },
  web: {
    border: css`var(--card-border, 1px solid ${color.outlineVariant})`,
    // The root starts every private property over, so a card in another's body never reads its parent's.
    "--card-own-padding": "initial",
    "--card-own-body-flex": "initial",
    "--card-own-body-min-height": "initial",
    "--card-own-body-overflow-y": "initial",
  },
  // `--card-border` is a custom property, so the border is written in `web`; native has its own.
  native: { borderWidth: 1, borderColor: color.outlineVariant },
});
