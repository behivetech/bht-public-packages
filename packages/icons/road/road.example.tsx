import { RoadIcon } from "./road.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const RoadIconSizes = () => (
  <>
    <RoadIcon size="sm" />
    <RoadIcon />
    <RoadIcon size="lg" />
    <RoadIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedRoadIcon = () => <RoadIcon titleAccess="Road" />;
