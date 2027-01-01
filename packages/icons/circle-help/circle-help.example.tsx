import { CircleHelpIcon } from "./circle-help.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CircleHelpIconSizes = () => (
  <>
    <CircleHelpIcon size="sm" />
    <CircleHelpIcon />
    <CircleHelpIcon size="lg" />
    <CircleHelpIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCircleHelpIcon = () => (
  <CircleHelpIcon titleAccess="Circle Help" />
);
