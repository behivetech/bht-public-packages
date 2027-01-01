import { ChevronUpIcon } from "./chevron-up.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ChevronUpIconSizes = () => (
  <>
    <ChevronUpIcon size="sm" />
    <ChevronUpIcon />
    <ChevronUpIcon size="lg" />
    <ChevronUpIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedChevronUpIcon = () => (
  <ChevronUpIcon titleAccess="Chevron Up" />
);
