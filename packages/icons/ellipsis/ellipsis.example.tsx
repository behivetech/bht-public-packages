import { EllipsisIcon } from "./ellipsis.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const EllipsisIconSizes = () => (
  <>
    <EllipsisIcon size="sm" />
    <EllipsisIcon />
    <EllipsisIcon size="lg" />
    <EllipsisIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedEllipsisIcon = () => <EllipsisIcon titleAccess="Ellipsis" />;
