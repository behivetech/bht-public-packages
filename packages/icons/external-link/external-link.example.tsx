import { ExternalLinkIcon } from "./external-link.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ExternalLinkIconSizes = () => (
  <>
    <ExternalLinkIcon size="sm" />
    <ExternalLinkIcon />
    <ExternalLinkIcon size="lg" />
    <ExternalLinkIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedExternalLinkIcon = () => (
  <ExternalLinkIcon titleAccess="External Link" />
);
