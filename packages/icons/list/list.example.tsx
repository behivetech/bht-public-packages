import { ListIcon } from "./list.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ListIconSizes = () => (
  <>
    <ListIcon size="sm" />
    <ListIcon />
    <ListIcon size="lg" />
    <ListIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedListIcon = () => <ListIcon titleAccess="List" />;
