import { UsersIcon } from "./users.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const UsersIconSizes = () => (
  <>
    <UsersIcon size="sm" />
    <UsersIcon />
    <UsersIcon size="lg" />
    <UsersIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedUsersIcon = () => <UsersIcon titleAccess="Users" />;
