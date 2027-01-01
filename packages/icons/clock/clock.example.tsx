import { ClockIcon } from "./clock.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ClockIconSizes = () => (
  <>
    <ClockIcon size="sm" />
    <ClockIcon />
    <ClockIcon size="lg" />
    <ClockIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedClockIcon = () => <ClockIcon titleAccess="Clock" />;
