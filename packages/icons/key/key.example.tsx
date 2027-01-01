import { KeyIcon } from "./key.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const KeyIconSizes = () => (
  <>
    <KeyIcon size="sm" />
    <KeyIcon />
    <KeyIcon size="lg" />
    <KeyIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedKeyIcon = () => <KeyIcon titleAccess="Key" />;
