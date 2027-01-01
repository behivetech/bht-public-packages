import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";
import { CURRENCY, DEFAULT_LOCALE, formatPrice } from "./format-price";
import { priceBlock } from "./price.block.native";
import type { PriceCurrency, PriceSize } from "./price";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { PriceCurrency, PriceSize } from "./price";

export interface PriceProps extends Omit<TextProps, "style" | "children"> {
  /** The amount in cents, as an integer; other values are rounded */
  amountCents: number;
  /** The currency code; only USD is supported, so it defaults to USD until a second currency is added */
  currency?: PriceCurrency;
  /** BCP 47 locale the amount is formatted in; defaults to en-US so the server render and hydration match */
  locale?: string;
  /** Controls the type size; defaults to md */
  size?: PriceSize;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<TextStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof priceBlock>;
}

/**
 * The React Native renderer of Price: the same formatting as the web one, in a `Text`. Nothing renders for an
 * amount that is not a number or a currency that is not supported.
 */
export const Price = ({
  amountCents,
  currency = CURRENCY,
  locale = DEFAULT_LOCALE,
  size = "md",
  style,
  styles,
  ...rest
}: PriceProps) => {
  const [rootProps] = useBlock(priceBlock, { [size]: true }, { style, styles });
  const formatted = formatPrice(amountCents, locale, currency);

  return formatted ? (
    <Text {...rest} {...rootProps}>
      {formatted.text}
    </Text>
  ) : null;
};
