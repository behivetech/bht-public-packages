// Converted from price.module.scss by `block convert`; this file is the source from here on.
import { defineBlock } from "@behivetech/blocks.core";
import { tokens } from "@behivetech/blocks.core/tokens";
const { color, type } = tokens;
export const priceBlock = defineBlock("BHT__Price", {
  color: color.onSurface,
  variants: {
    sm: {
      fontFamily: type.titleSmall.font,
      fontSize: type.titleSmall.size,
      fontWeight: type.titleSmall.weight,
      lineHeight: type.titleSmall.lineHeight,
      letterSpacing: type.titleSmall.tracking,
    },
    md: {
      fontFamily: type.titleMedium.font,
      fontSize: type.titleMedium.size,
      fontWeight: type.titleMedium.weight,
      lineHeight: type.titleMedium.lineHeight,
      letterSpacing: type.titleMedium.tracking,
    },
    lg: {
      fontFamily: type.headlineSmall.font,
      fontSize: type.headlineSmall.size,
      fontWeight: type.headlineSmall.weight,
      lineHeight: type.headlineSmall.lineHeight,
      letterSpacing: type.headlineSmall.tracking,
    },
  },
  web: {
    display: "inline-block",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  // Native: as wide as its content in a column, as the inline element is on the web (React Native stretches a
  // column's children unless they say otherwise).
  native: { alignSelf: "flex-start" },
});
