import { CarIcon } from "./car.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CarIconSizes = () => (
  <>
    <CarIcon size="sm" />
    <CarIcon />
    <CarIcon size="lg" />
    <CarIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCarIcon = () => <CarIcon titleAccess="Car" />;
