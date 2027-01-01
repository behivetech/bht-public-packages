import { UserIcon } from "./user.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const UserIconSizes = () => (
  <>
    <UserIcon size="sm" />
    <UserIcon />
    <UserIcon size="lg" />
    <UserIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedUserIcon = () => <UserIcon titleAccess="User" />;
