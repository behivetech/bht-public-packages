import { CheckIcon } from "./check.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CheckIconSizes = () => (
  <>
    <CheckIcon size="sm" />
    <CheckIcon />
    <CheckIcon size="lg" />
    <CheckIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCheckIcon = () => <CheckIcon titleAccess="Check" />;
