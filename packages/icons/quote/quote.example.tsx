import { QuoteIcon } from "./quote.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const QuoteIconSizes = () => (
  <>
    <QuoteIcon size="sm" />
    <QuoteIcon />
    <QuoteIcon size="lg" />
    <QuoteIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedQuoteIcon = () => <QuoteIcon titleAccess="Quote" />;
