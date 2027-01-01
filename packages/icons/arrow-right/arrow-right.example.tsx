import { ArrowRightIcon } from "./arrow-right.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ArrowRightIconSizes = () => (
  <>
    <ArrowRightIcon size="sm" />
    <ArrowRightIcon />
    <ArrowRightIcon size="lg" />
    <ArrowRightIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedArrowRightIcon = () => (
  <ArrowRightIcon titleAccess="Arrow Right" />
);
