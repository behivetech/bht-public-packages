import { BoldIcon } from "./bold.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const BoldIconSizes = () => (
  <>
    <BoldIcon size="sm" />
    <BoldIcon />
    <BoldIcon size="lg" />
    <BoldIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedBoldIcon = () => <BoldIcon titleAccess="Bold" />;
