import { ArrowLeftIcon } from "./arrow-left.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ArrowLeftIconSizes = () => (
  <>
    <ArrowLeftIcon size="sm" />
    <ArrowLeftIcon />
    <ArrowLeftIcon size="lg" />
    <ArrowLeftIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedArrowLeftIcon = () => (
  <ArrowLeftIcon titleAccess="Arrow Left" />
);
