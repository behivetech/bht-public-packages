import { PowerIcon } from "./power.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const PowerIconSizes = () => (
  <>
    <PowerIcon size="sm" />
    <PowerIcon />
    <PowerIcon size="lg" />
    <PowerIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedPowerIcon = () => <PowerIcon titleAccess="Power" />;
