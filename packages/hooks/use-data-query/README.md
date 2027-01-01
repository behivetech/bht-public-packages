# Use Data Query

The one wrapper over TanStack Query for the apps in this repo: `useDataQuery` reads a value and `useCursorQuery` loads a keyset-paged list one page at a time, so no component imports `@tanstack/react-query` itself.

## Usage

```jsx
import {
  DataQueryProvider,
  useCursorQuery,
} from "@behivetech/hooks.use-data-query";

const List = () => {
  const { items, hasMore, loadMore } = useCursorQuery({
    queryKey: ["example"],
    initialPage: { items: [1, 2], nextCursor: "2" },
    fetchPage: async () => ({ items: [3, 4], nextCursor: null }),
    getItemKey: (item) => item,
  });
  return (
    <div>
      <p>{items.join(", ")}</p>
      {hasMore && (
        <button type="button" onClick={loadMore}>
          Load more
        </button>
      )}
    </div>
  );
};

const Example = () => (
  <DataQueryProvider>
    <List />
  </DataQueryProvider>
);

<Example />;
```

Mount one `DataQueryProvider` above the hooks. After a change the cached pages no longer show, `useInvalidateData()` drops them by key prefix. The cache lives in memory only: never persist it, and never put personal data or a secret in a query key.

The ```jsx block above runs live on the docs site. The signature, parameters and return value shown there come from the hook's TypeScript and JSDoc; keep the `@param`, `@returns` and `@example` tags current.
