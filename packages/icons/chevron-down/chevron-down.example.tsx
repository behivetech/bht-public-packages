import { ChevronDownIcon } from "./chevron-down.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ChevronDownIconSizes = () => (
  <>
    <ChevronDownIcon size="sm" />
    <ChevronDownIcon />
    <ChevronDownIcon size="lg" />
    <ChevronDownIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedChevronDownIcon = () => (
  <ChevronDownIcon titleAccess="Chevron Down" />
);
