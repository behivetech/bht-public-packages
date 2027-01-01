import { LockIcon } from "./lock.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const LockIconSizes = () => (
  <>
    <LockIcon size="sm" />
    <LockIcon />
    <LockIcon size="lg" />
    <LockIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedLockIcon = () => <LockIcon titleAccess="Lock" />;
