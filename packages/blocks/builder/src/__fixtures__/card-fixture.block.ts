/**
 * A worked example of the block format, with the imports of the package. Its expected CSS and native
 * output are `expected/card-fixture.css.txt` and `expected/card-fixture.native.txt`: keep the three equal.
 */
import { css, defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color, spacing, shape, type, state, motion } = tokens;

export const fixtureCard = defineBlock("BHT__FixtureCard", {
  backgroundColor: color.surface,
  color: color.onSurface,
  border: [1, "solid", color.outlineVariant],
  borderRadius: shape.cornerMedium,
  minWidth: 0,

  // a root rule by sibling position: only the second card onwards gets space above it
  nth: { notFirst: { marginBlockStart: spacing[4] } },

  children: {
    header: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing[4],
      padding: [spacing[4], spacing[6]],
      borderBottom: [1, "solid", color.outlineVariant],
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
      web: {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      },
    },
    action: {
      display: "flex",
      alignItems: "center",
      gap: spacing[2],
      flexShrink: 0,
      // a child rule by sibling position: actions after the first are spaced apart
      nth: { notFirst: { marginInlineStart: spacing[2] } },
    },
    bodyPadding: {
      width: "100%",
      padding: 0,
      margin: 0,
      backgroundColor: "transparent",
      borderWidth: 0,
      web: {
        display: "block",
        font: "inherit",
        color: "inherit",
        textAlign: "inherit",
        overflowWrap: "anywhere",
      },
    },
  },

  variants: {
    interactive: {
      overflow: "hidden",
      children: {
        bodyPadding: {
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: spacing[2],
          textAlign: "center",
          // `::after` is the state layer; hover and pressed are web-only here, native uses `pressed`
          states: {
            focusVisible: {
              outlineWidth: 3,
              outlineStyle: "solid",
              outlineColor: color.secondary,
              outlineOffset: -3,
            },
          },
          a11y: { role: "button" },
          web: {
            isolation: "isolate",
            cursor: "pointer",
            "&::after": {
              content: '""',
              position: "absolute",
              inset: 0,
              background: "currentColor",
              opacity: 0,
              pointerEvents: "none",
              transition: css`opacity ${motion.durationShort2} ${motion.easingStandard}`,
            },
            "&:hover::after": { opacity: state.hoverOpacity },
            "&:focus-visible::after": { opacity: state.focusOpacity },
            "&:active::after": { opacity: state.pressedOpacity },
          },
          native: { states: { pressed: { opacity: 0.88 } } },
        },
      },
    },
    scrollableBody: {
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      children: {
        bodyPadding: { flex: 1, minHeight: 0, web: { overflowY: "auto" } },
      },
    },
    paddingNone: { children: { bodyPadding: { padding: 0 } } },
    paddingSm: { children: { bodyPadding: { padding: spacing[3] } } },
    paddingMd: { children: { bodyPadding: { padding: spacing[5] } } },
    paddingLg: { children: { bodyPadding: { padding: spacing[8] } } },
  },
});
