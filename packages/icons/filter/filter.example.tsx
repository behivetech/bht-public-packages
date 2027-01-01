import { FilterIcon } from "./filter.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const FilterIconSizes = () => (
  <>
    <FilterIcon size="sm" />
    <FilterIcon />
    <FilterIcon size="lg" />
    <FilterIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedFilterIcon = () => <FilterIcon titleAccess="Filter" />;
