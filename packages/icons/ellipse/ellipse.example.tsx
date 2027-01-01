import { EllipseIcon } from "./ellipse.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const EllipseIconSizes = () => (
  <>
    <EllipseIcon size="sm" />
    <EllipseIcon />
    <EllipseIcon size="lg" />
    <EllipseIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedEllipseIcon = () => <EllipseIcon titleAccess="Ellipse" />;
