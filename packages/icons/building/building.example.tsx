import { BuildingIcon } from "./building.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const BuildingIconSizes = () => (
  <>
    <BuildingIcon size="sm" />
    <BuildingIcon />
    <BuildingIcon size="lg" />
    <BuildingIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedBuildingIcon = () => <BuildingIcon titleAccess="Building" />;
