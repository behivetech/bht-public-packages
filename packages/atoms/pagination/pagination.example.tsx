import { useState } from "react";
import { Pagination } from "./pagination.js";

/** A list of 112 rows, 25 to a page. The caller holds the page and the page size and updates them in `action`. */
export const BasicPagination = () => {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(25);

  return (
    <Pagination
      total={112}
      page={page}
      pageSize={pageSize}
      action={(nextPage, nextSize) => {
        setPage(nextPage);
        setPageSize(nextSize);
      }}
    />
  );
};

/** While a page loads, `pending` shows a spinner beside the position; the buttons stay usable. */
export const PaginationPending = () => (
  <Pagination total={112} page={3} pageSize={25} pending action={() => {}} />
);

/** Inert, for a list that cannot change page now. */
export const PaginationDisabled = () => (
  <Pagination total={112} page={2} pageSize={25} disabled action={() => {}} />
);

/** The compact layout: the short "Rows" label and the position on the right. Below the `sm` breakpoint it is on by itself. */
export const PaginationCompact = () => (
  <Pagination total={112} page={1} pageSize={25} compact action={() => {}} />
);
