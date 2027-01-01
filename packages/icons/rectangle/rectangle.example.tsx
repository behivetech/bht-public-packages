import { RectangleIcon } from "./rectangle.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const RectangleIconSizes = () => (
  <>
    <RectangleIcon size="sm" />
    <RectangleIcon />
    <RectangleIcon size="lg" />
    <RectangleIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedRectangleIcon = () => (
  <RectangleIcon titleAccess="Rectangle" />
);
