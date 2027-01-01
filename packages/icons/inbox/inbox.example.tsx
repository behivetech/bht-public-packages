import { InboxIcon } from "./inbox.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const InboxIconSizes = () => (
  <>
    <InboxIcon size="sm" />
    <InboxIcon />
    <InboxIcon size="lg" />
    <InboxIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedInboxIcon = () => <InboxIcon titleAccess="Inbox" />;
