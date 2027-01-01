import { BoxIcon } from "./box.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const BoxIconSizes = () => (
  <>
    <BoxIcon size="sm" />
    <BoxIcon />
    <BoxIcon size="lg" />
    <BoxIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedBoxIcon = () => <BoxIcon titleAccess="Box" />;
