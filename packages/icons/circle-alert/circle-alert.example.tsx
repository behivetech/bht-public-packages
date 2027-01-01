import { CircleAlertIcon } from "./circle-alert.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CircleAlertIconSizes = () => (
  <>
    <CircleAlertIcon size="sm" />
    <CircleAlertIcon />
    <CircleAlertIcon size="lg" />
    <CircleAlertIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCircleAlertIcon = () => (
  <CircleAlertIcon titleAccess="Circle Alert" />
);
