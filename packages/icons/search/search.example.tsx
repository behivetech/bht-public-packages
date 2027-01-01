import { SearchIcon } from "./search.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const SearchIconSizes = () => (
  <>
    <SearchIcon size="sm" />
    <SearchIcon />
    <SearchIcon size="lg" />
    <SearchIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedSearchIcon = () => <SearchIcon titleAccess="Search" />;
