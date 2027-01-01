/** The locale a price is formatted in when none is given, so the server render and hydration match. */
export const DEFAULT_LOCALE = "en-US";
/** The one currency Price supports until a second is added. */
export const CURRENCY = "USD";
const FRACTION_DIGITS = 2;

const formatters = new Map<string, Intl.NumberFormat>();

/** Intl.NumberFormat v3 formats a decimal string exactly; this TypeScript lib only types number | bigint. */
type DecimalFormatter = { format: (value: string) => string };

/** Returns the cached USD formatter for a locale, so long lists build each one once. */
const getFormatter = (locale: string) => {
  const formatter =
    formatters.get(locale) ??
    new Intl.NumberFormat(locale, { style: "currency", currency: CURRENCY });
  formatters.set(locale, formatter);
  return formatter;
};

/**
 * Builds the exact decimal string for an integer amount of cents without
 * floating-point division, so large amounts keep every cent and -0 becomes 0.
 */
const toDecimal = (amountCents: number) => {
  const rounded = Math.round(amountCents) + 0;
  const digits = String(Math.abs(rounded)).padStart(FRACTION_DIGITS + 1, "0");
  const whole = digits.slice(0, -FRACTION_DIGITS);
  const fraction = digits.slice(-FRACTION_DIGITS);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}${whole}.${fraction}`;
};

/**
 * The plain decimal and the formatted text of an amount of cents, or `undefined` when the amount is not a finite
 * number or the currency is not supported. Shared by the web and the React Native renderers.
 *
 * @param amountCents The amount in cents; other values are rounded
 * @param locale A BCP 47 locale
 * @param currency The currency code
 */
export const formatPrice = (
  amountCents: number,
  locale: string,
  currency: string,
): { decimal: string; text: string } | undefined => {
  let result: { decimal: string; text: string } | undefined;

  if (Number.isFinite(amountCents) && currency === CURRENCY) {
    const decimal = toDecimal(amountCents);

    result = {
      decimal,
      text: (getFormatter(locale) as unknown as DecimalFormatter).format(
        decimal,
      ),
    };
  }

  return result;
};
