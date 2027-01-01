import { ListChecksIcon } from "./list-checks.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ListChecksIconSizes = () => (
  <>
    <ListChecksIcon size="sm" />
    <ListChecksIcon />
    <ListChecksIcon size="lg" />
    <ListChecksIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedListChecksIcon = () => (
  <ListChecksIcon titleAccess="List Checks" />
);
