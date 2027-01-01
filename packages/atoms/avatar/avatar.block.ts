// Converted from avatar.module.scss by `block convert`; this file is the source from here on.
import { defineBlock, hook } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, shape, type } = tokens;
const avatarRadius = hook("avatar-radius", shape.cornerFull);
export const avatar = defineBlock("BHT__Avatar", {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  overflow: "hidden",
  backgroundColor: color.primaryContainer,
  color: color.onPrimaryContainer,
  borderRadius: avatarRadius,
  fontFamily: type.labelLarge.font,
  children: {
    image: { width: "100%", height: "100%", web: { objectFit: "cover" } },
    content: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
    },
  },
  // The size and the corner are custom properties on the web (a consumer sets `--avatar-size` and the like), and
  // plain values on native, which has no cascade to read them from.
  variants: {
    sm: {
      web: { "--avatar-size": "2rem", "--avatar-font-size": "0.75rem" },
      native: { width: "2rem", height: "2rem", fontSize: "0.75rem" },
    },
    md: {
      web: { "--avatar-size": "2.5rem", "--avatar-font-size": "0.875rem" },
      native: { width: "2.5rem", height: "2.5rem", fontSize: "0.875rem" },
    },
    lg: {
      web: { "--avatar-size": "3.5rem", "--avatar-font-size": "1.25rem" },
      native: { width: "3.5rem", height: "3.5rem", fontSize: "1.25rem" },
    },
    circle: { web: { "--avatar-radius": shape.cornerFull } },
    square: {
      web: { "--avatar-radius": shape.cornerMedium },
      native: { borderRadius: shape.cornerMedium },
    },
  },
  web: {
    width: "var(--avatar-size, 2.5rem)",
    height: "var(--avatar-size, 2.5rem)",
    fontSize: "var(--avatar-font-size, 0.875rem)",
    fontWeight: type.labelLarge.weight,
    lineHeight: "1",
    userSelect: "none",
  },
  native: { fontWeight: type.labelLarge.weight },
});
