import { CompassIcon } from "./compass.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CompassIconSizes = () => (
  <>
    <CompassIcon size="sm" />
    <CompassIcon />
    <CompassIcon size="lg" />
    <CompassIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCompassIcon = () => <CompassIcon titleAccess="Compass" />;
