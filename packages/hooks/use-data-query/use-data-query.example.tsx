import { Button } from "@behivetech/atoms.button";
import { DataQueryProvider } from "./data-query-provider.js";
import { useCursorQuery } from "./use-data-query.js";

const fetchPage = async (cursor: string) => {
  const start = Number(cursor);

  return {
    items: [start, start + 1],
    nextCursor: start + 2 > 6 ? null : String(start + 2),
  };
};

const List = () => {
  const { items, hasMore, isLoadingMore, loadMore } = useCursorQuery({
    queryKey: ["example-list"],
    initialPage: { items: [1, 2], nextCursor: "3" },
    fetchPage,
    getItemKey: (item) => item,
  });

  return (
    <div>
      <p>{items.join(", ")}</p>
      {hasMore && (
        <Button variant="secondary" disabled={isLoadingMore} onClick={loadMore}>
          Load more
        </Button>
      )}
    </div>
  );
};

/** A cursor-paged list: the first page comes with the render, and "Load more" fetches the next one until the cursor runs out. */
export const BasicUseDataQuery = () => (
  <DataQueryProvider>
    <List />
  </DataQueryProvider>
);
