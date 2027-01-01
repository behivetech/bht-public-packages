import { ChevronRightIcon } from "./chevron-right.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ChevronRightIconSizes = () => (
  <>
    <ChevronRightIcon size="sm" />
    <ChevronRightIcon />
    <ChevronRightIcon size="lg" />
    <ChevronRightIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedChevronRightIcon = () => (
  <ChevronRightIcon titleAccess="Chevron Right" />
);
