// Converted from spinner.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape } = tokens;
export const spinner = defineBlock("BHT__Spinner", {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  children: {
    circle: {
      borderStyle: "solid",
      borderColor: color.secondaryContainer,
      borderTopColor: color.primary,
      borderRadius: shape.cornerFull,
      web: {
        display: "block",
        animation: "spinner-rotate 0.7s linear infinite",
      },
    },
    // Native only: the platform's indicator, which draws at two sizes alone ("small" 20 dp, "large" 36 dp): sm
    // and md take their ring's box and scale the small one to fill it, so the three sizes differ on iOS as on the web.
    indicator: {},
  },
  variants: {
    sm: {
      children: {
        circle: { width: "1rem", height: "1rem", borderWidth: 2 },
        indicator: {
          native: {
            width: "1rem",
            height: "1rem",
            transform: [{ scale: 0.8 }],
          },
        },
      },
    },
    md: {
      children: {
        circle: { width: "1.5rem", height: "1.5rem", borderWidth: 2 },
        indicator: {
          native: {
            width: "1.5rem",
            height: "1.5rem",
            transform: [{ scale: 1.2 }],
          },
        },
      },
    },
    lg: {
      children: {
        circle: { width: "2.5rem", height: "2.5rem", borderWidth: 3 },
      },
    },
  },
  web: { "@keyframes spinner-rotate": { to: { transform: "rotate(360deg)" } } },
  // Native: as wide as its content in a column, as the inline element is on the web (React Native stretches a
  // column's children unless they say otherwise).
  native: { alignSelf: "flex-start" },
});
