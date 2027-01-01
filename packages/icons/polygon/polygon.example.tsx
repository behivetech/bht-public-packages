import { PolygonIcon } from "./polygon.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const PolygonIconSizes = () => (
  <>
    <PolygonIcon size="sm" />
    <PolygonIcon />
    <PolygonIcon size="lg" />
    <PolygonIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedPolygonIcon = () => <PolygonIcon titleAccess="Polygon" />;
