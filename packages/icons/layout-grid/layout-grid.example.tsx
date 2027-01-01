import { LayoutGridIcon } from "./layout-grid.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const LayoutGridIconSizes = () => (
  <>
    <LayoutGridIcon size="sm" />
    <LayoutGridIcon />
    <LayoutGridIcon size="lg" />
    <LayoutGridIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedLayoutGridIcon = () => (
  <LayoutGridIcon titleAccess="Layout Grid" />
);
