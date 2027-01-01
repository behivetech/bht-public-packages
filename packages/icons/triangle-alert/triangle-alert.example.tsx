import { TriangleAlertIcon } from "./triangle-alert.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const TriangleAlertIconSizes = () => (
  <>
    <TriangleAlertIcon size="sm" />
    <TriangleAlertIcon />
    <TriangleAlertIcon size="lg" />
    <TriangleAlertIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedTriangleAlertIcon = () => (
  <TriangleAlertIcon titleAccess="Triangle Alert" />
);
