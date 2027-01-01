import { CloseIcon } from "./close.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CloseIconSizes = () => (
  <>
    <CloseIcon size="sm" />
    <CloseIcon />
    <CloseIcon size="lg" />
    <CloseIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCloseIcon = () => <CloseIcon titleAccess="Close" />;
