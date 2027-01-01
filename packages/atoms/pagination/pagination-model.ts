/** The default rows-per-page choices. */
export const DEFAULT_PAGE_SIZE_OPTIONS = [25, 50, 100];

/** The texts of a Pagination, for translation. Each has an English default. */
export interface PaginationLabels {
  /** The rows-per-page label, and the name a screen reader gives the page size choice; defaults to "Rows per page" */
  rowsPerPage: string;
  /** The short rows-per-page label shown on a narrow screen; a screen reader still says `rowsPerPage`. Defaults to "Rows" */
  rows: string;
  /** The name of the previous page button; defaults to "Previous page" */
  previous: string;
  /** The name of the next page button; defaults to "Next page" */
  next: string;
  /** What a screen reader says for the spinner shown while a page loads; defaults to "Loading" */
  loading: string;
  /** The position as shown, for rows 26 to 50 of 112; defaults to "26–50 of 112" */
  range: (from: number, to: number, total: number) => string;
  /** The position as a screen reader says it; defaults to "Rows 26 to 50 of 112" */
  rangeSpoken: (from: number, to: number, total: number) => string;
}

/** The English texts. */
export const DEFAULT_LABELS: PaginationLabels = {
  rowsPerPage: "Rows per page",
  rows: "Rows",
  previous: "Previous page",
  next: "Next page",
  loading: "Loading",
  range: (from, to, total) => `${from}–${to} of ${total}`,
  rangeSpoken: (from, to, total) => `Rows ${from} to ${to} of ${total}`,
};

/** What Pagination shows and offers for a page: the rows it covers, whether a step is possible, the size choices. */
export interface PaginationView {
  from: number;
  to: number;
  lastPage: number;
  atFirst: boolean;
  atLast: boolean;
  sizes: number[];
}

/**
 * Works out what the control shows from the list's size and the current page. A page below 1 or past the end is
 * held to the nearest real page, and a page size the options lack is added to them, so the choice always shows
 * the size in use.
 */
export const readPagination = (
  total: number,
  page: number,
  pageSize: number,
  pageSizeOptions: number[],
): PaginationView => {
  const size = Math.max(1, Math.floor(pageSize));
  const lastPage = Math.max(1, Math.ceil(Math.max(0, total) / size));
  const current = Math.min(lastPage, Math.max(1, Math.floor(page)));
  const sizes = pageSizeOptions.includes(size)
    ? pageSizeOptions
    : [...pageSizeOptions, size].sort((a, b) => a - b);

  return {
    from: total > 0 ? (current - 1) * size + 1 : 0,
    to: Math.min(current * size, Math.max(0, total)),
    lastPage,
    atFirst: current <= 1,
    atLast: current >= lastPage,
    sizes,
  };
};
