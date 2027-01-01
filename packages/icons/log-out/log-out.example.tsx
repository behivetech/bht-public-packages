import { LogOutIcon } from "./log-out.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const LogOutIconSizes = () => (
  <>
    <LogOutIcon size="sm" />
    <LogOutIcon />
    <LogOutIcon size="lg" />
    <LogOutIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedLogOutIcon = () => <LogOutIcon titleAccess="Log Out" />;
