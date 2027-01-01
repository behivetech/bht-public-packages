import { Price } from "./price.js";

/** The default md size, formatted from integer cents. */
export const BasicPrice = () => <Price amountCents={125000} currency="USD" />;

/** Every size: sm for list meta, md for checkout lines, lg for detail pages and totals. */
export const PriceSizes = () => (
  <>
    <Price amountCents={125000} currency="USD" size="sm" />{" "}
    <Price amountCents={125000} currency="USD" size="md" />{" "}
    <Price amountCents={125000} currency="USD" size="lg" />
  </>
);

/** The amount is formatted in the given locale; the value attribute stays a plain decimal. */
export const PriceLocale = () => (
  <Price amountCents={125000} currency="USD" locale="de-DE" />
);
