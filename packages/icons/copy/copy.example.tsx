import { CopyIcon } from "./copy.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CopyIconSizes = () => (
  <>
    <CopyIcon size="sm" />
    <CopyIcon />
    <CopyIcon size="lg" />
    <CopyIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCopyIcon = () => <CopyIcon titleAccess="Copy" />;
