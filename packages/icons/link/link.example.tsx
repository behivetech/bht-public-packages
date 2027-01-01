import { LinkIcon } from "./link.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const LinkIconSizes = () => (
  <>
    <LinkIcon size="sm" />
    <LinkIcon />
    <LinkIcon size="lg" />
    <LinkIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedLinkIcon = () => <LinkIcon titleAccess="Link" />;
