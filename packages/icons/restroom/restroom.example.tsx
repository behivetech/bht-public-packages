import { RestroomIcon } from "./restroom.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const RestroomIconSizes = () => (
  <>
    <RestroomIcon size="sm" />
    <RestroomIcon />
    <RestroomIcon size="lg" />
    <RestroomIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedRestroomIcon = () => <RestroomIcon titleAccess="Restroom" />;
