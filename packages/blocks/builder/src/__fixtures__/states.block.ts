/**
 * A block that uses `states`, `nth`, `media` and the `web` and `native` hatches, written with `defineBlock`
 * (issue #571). The tests build it and read the output on both platforms.
 */
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";

const { color } = tokens;

export const list = defineBlock("BHT__StatesList", {
  display: "flex",
  flexDirection: "column",
  backgroundColor: color.surface,
  states: {
    hover: {
      backgroundColor: color.surfaceContainer,
      // the root's hover also restyles this child: `.Root:hover .Root__title`
      children: { title: { opacity: 0.6 } },
    },
    pressed: { opacity: 0.7 },
  },
  media: {
    // written out of order on purpose: the CSS and the plan follow the breakpoints' order
    lg: { padding: "2rem" },
    md: { padding: "1.5rem" },
    reducedMotion: { opacity: 1 },
  },
  web: {
    cursor: "pointer",
    WebkitLineClamp: 2,
    "&::after": { content: '""' },
    "&:hover, &:focus-visible": { outlineWidth: 2 },
    "@keyframes list-fade": {
      "0%, 100%": { opacity: 0 },
      "50%": { opacity: 1 },
    },
  },
  native: { elevation: 2, states: { pressed: { opacity: 0.5 } } },
  children: {
    row: {
      paddingTop: "0.5rem",
      color: color.onSurface,
      nth: { notFirst: { borderTopWidth: 1 }, last: { marginBottom: 0 } },
      states: { hover: { backgroundColor: color.surfaceVariant } },
      media: { sm: { paddingTop: "1rem" } },
    },
    title: { fontWeight: "600" },
    field: {
      web: {
        "&::placeholder": { color: color.onSurfaceVariant },
        "&::selection": { backgroundColor: color.primary },
      },
    },
  },
  variants: {
    dense: {
      states: { hover: { opacity: 1, children: { title: { opacity: 1 } } } },
      media: { md: { padding: "0.5rem" } },
      children: {
        row: { nth: { odd: { backgroundColor: color.surfaceVariant } } },
      },
    },
  },
});
