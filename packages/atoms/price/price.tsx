import { type HTMLAttributes } from "react";

import "./price.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { priceBlock } from "./price.block.web";
import { CURRENCY, DEFAULT_LOCALE, formatPrice } from "./format-price";

/** The type sizes a Price can render at. */
export type PriceSize = "sm" | "md" | "lg";

export type PriceCurrency = typeof CURRENCY;

/** Props for Price: an amount of cents, a locale and a size. */
export interface PriceProps extends HTMLAttributes<HTMLDataElement> {
  /** The amount in cents, as an integer; other values are rounded */
  amountCents: number;
  /** The currency code; only USD is supported, so it defaults to USD until a second currency is added */
  currency?: PriceCurrency;
  /** BCP 47 locale the amount is formatted in; defaults to en-US so the server render and hydration match */
  locale?: string;
  /** Controls the type size; defaults to md */
  size?: PriceSize;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof priceBlock>;
}

/**
 * Formats an amount of minor units as money for a locale and renders it in a
 * `<data>` element whose `value` is the plain decimal, so it stays readable by
 * machines whatever the locale.
 */
export const Price = ({
  amountCents,
  currency = CURRENCY,
  locale = DEFAULT_LOCALE,
  size = "md",
  className,
  styles,
  ...rest
}: PriceProps) => {
  const [rootProps] = useBlock(
    priceBlock,
    { [size]: true },
    { className, styles },
  );

  const formatted = formatPrice(amountCents, locale, currency);
  const price = formatted ? (
    <data {...rest} {...rootProps} value={formatted.decimal}>
      {formatted.text}
    </data>
  ) : null;

  return price;
};
