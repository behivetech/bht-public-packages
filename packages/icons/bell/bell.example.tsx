import { BellIcon } from "./bell.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const BellIconSizes = () => (
  <>
    <BellIcon size="sm" />
    <BellIcon />
    <BellIcon size="lg" />
    <BellIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedBellIcon = () => <BellIcon titleAccess="Bell" />;
