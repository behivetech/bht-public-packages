import { ListOrderedIcon } from "./list-ordered.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ListOrderedIconSizes = () => (
  <>
    <ListOrderedIcon size="sm" />
    <ListOrderedIcon />
    <ListOrderedIcon size="lg" />
    <ListOrderedIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedListOrderedIcon = () => (
  <ListOrderedIcon titleAccess="List Ordered" />
);
