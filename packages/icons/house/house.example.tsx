import { HouseIcon } from "./house.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const HouseIconSizes = () => (
  <>
    <HouseIcon size="sm" />
    <HouseIcon />
    <HouseIcon size="lg" />
    <HouseIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedHouseIcon = () => <HouseIcon titleAccess="House" />;
