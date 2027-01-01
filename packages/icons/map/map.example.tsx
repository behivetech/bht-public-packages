import { MapIcon } from "./map.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const MapIconSizes = () => (
  <>
    <MapIcon size="sm" />
    <MapIcon />
    <MapIcon size="lg" />
    <MapIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedMapIcon = () => <MapIcon titleAccess="Map" />;
