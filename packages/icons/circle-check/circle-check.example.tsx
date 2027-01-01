import { CircleCheckIcon } from "./circle-check.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CircleCheckIconSizes = () => (
  <>
    <CircleCheckIcon size="sm" />
    <CircleCheckIcon />
    <CircleCheckIcon size="lg" />
    <CircleCheckIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCircleCheckIcon = () => (
  <CircleCheckIcon titleAccess="Circle Check" />
);
