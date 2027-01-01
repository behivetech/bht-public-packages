import { ThermometerIcon } from "./thermometer.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ThermometerIconSizes = () => (
  <>
    <ThermometerIcon size="sm" />
    <ThermometerIcon />
    <ThermometerIcon size="lg" />
    <ThermometerIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedThermometerIcon = () => (
  <ThermometerIcon titleAccess="Thermometer" />
);
