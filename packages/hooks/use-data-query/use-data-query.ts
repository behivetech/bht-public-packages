import {
  hashKey,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";

/** How long the later pages of a list stay cached after it unmounts: long enough to come back from an order and find them and short enough that a list left for long starts from a fresh first page. */
const CURSOR_GC_MS = 30_000;

/** One page of a list read with a keyset cursor. */
export interface CursorPage<TItem> {
  /** The rows of this page, in display order. */
  items: TItem[];
  /** Where the next page starts, or `null` when this is the last page. */
  nextCursor: string | null;
}

/** Options of `useDataQuery`. */
export interface UseDataQueryOptions<TData> {
  /** Identifies the read in the in-memory cache. Never put a secret in it. */
  queryKey: QueryKey;
  /** Reads the data, usually by calling a server action. */
  queryFn: () => Promise<TData>;
  /** Set to `false` to hold the read until its inputs exist. Defaults to `true`. */
  enabled?: boolean;
  /** Reads again on this schedule while the read is enabled: a delay in milliseconds, `false` for no schedule, or a function given the last data and asked after each read, so the delay can change over time or stop once the data says so. Defaults to `false`. */
  refetchInterval?:
    number | false | ((data: TData | undefined) => number | false);
}

/** What `useDataQuery` returns. */
export interface UseDataQueryResult<TData> {
  /** The last successful read, if any. */
  data: TData | undefined;
  /** True while the first read has no data yet. */
  isLoading: boolean;
  /** True when the last read failed. */
  isError: boolean;
  /** Reads again. */
  refetch: () => void;
}

/**
 * Reads one value and caches it in memory for the page's lifetime. It is the
 * only door to `useQuery` for the apps in this repo, so cache settings live in
 * one place and no component imports `@tanstack/react-query` itself.
 *
 * @param options The cache key and the read.
 * @returns The data and its loading and error flags.
 * @example
 * ```tsx
 * const { data, isLoading } = useDataQuery({
 *   queryKey: ['refund', orderNumber],
 *   queryFn: () => readRefund(orderNumber),
 * });
 * ```
 */
export function useDataQuery<TData>({
  queryKey,
  queryFn,
  enabled = true,
  refetchInterval = false,
}: UseDataQueryOptions<TData>): UseDataQueryResult<TData> {
  const query = useQuery({
    queryKey,
    queryFn,
    enabled,
    refetchInterval:
      typeof refetchInterval === "function"
        ? (current) => refetchInterval(current.state.data)
        : refetchInterval,
  });
  const { refetch } = query;
  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: retry,
  };
}

/**
 * Returns a function that drops what the app cached under a key prefix. Reads
 * no component is showing are removed, so the next visit starts from the
 * server's fresh first page. Reads on screen stay (a mounted list keeps the
 * rows it shows) and are marked stale, and `useDataQuery` reads among them are
 * fetched again. Call it after a change the cached data no longer shows, such
 * as an order action, and leave it alone when nothing changed, so coming back
 * keeps the pages already loaded.
 *
 * @returns `invalidate(keyPrefix)`, for example `invalidate(['orders'])`.
 * @example
 * ```tsx
 * const invalidate = useInvalidateData();
 * await refundOrder(number);
 * invalidate(['orders']);
 * ```
 */
export function useInvalidateData(): (keyPrefix: QueryKey) => void {
  const client = useQueryClient();

  return useCallback(
    (keyPrefix: QueryKey) => {
      client.removeQueries({
        queryKey: keyPrefix,
        predicate: (query) => query.getObserversCount() === 0,
      });
      void client.invalidateQueries({ queryKey: keyPrefix });
    },
    [client],
  );
}

/** Options of `useCursorQuery`. */
export interface UseCursorQueryOptions<TItem> {
  /** Identifies the list in the in-memory cache; include the first page's `nextCursor` so a changed head is a new list. Never put a secret in it. */
  queryKey: QueryKey;
  /** The first page, from the server render. It is never cached or refetched here, so it is always fresh. */
  initialPage: CursorPage<TItem>;
  /** Reads the page that starts at a cursor, usually by calling a server action. */
  fetchPage: (cursor: string) => Promise<CursorPage<TItem>>;
  /** A stable identity per row. A row seen twice is kept once, as a guard on top of the keyset. */
  getItemKey: (item: TItem) => string | number;
}

/** What `useCursorQuery` returns. */
export interface UseCursorQueryResult<TItem> {
  /** The first page then every loaded page, without repeated rows. */
  items: TItem[];
  /** True while a page remains to load. */
  hasMore: boolean;
  /** True while a page is on its way. */
  isLoadingMore: boolean;
  /** True when the last page read failed; the rows already loaded stay. */
  isError: boolean;
  /** How many rows the last successful page held, `0` before any load. */
  loadedCount: number;
  /** True once any page after the first was loaded. */
  hasLoadedMore: boolean;
  /** Reads the next page. Does nothing while one is on its way or none remains. */
  loadMore: () => void;
  /** Reads again the page that failed, from the same cursor. */
  retry: () => void;
}

const dedupe = <TItem>(
  items: TItem[],
  getItemKey: (item: TItem) => string | number,
): TItem[] => {
  const seen = new Set<string | number>();

  return items.filter((item) => {
    const key = getItemKey(item);
    const isNew = !seen.has(key);

    seen.add(key);

    return isNew;
  });
};

/**
 * Loads a keyset-paged list one page at a time over `useInfiniteQuery`. The
 * first page comes from the caller (the server render) and only the pages after
 * it are cached, so coming back to the list shows the fresh first page and the
 * pages the reader had loaded. A failed read keeps the rows and waits for
 * `retry`; nothing retries by itself.
 *
 * @param options The list's key, first page and page read.
 * @returns The rows so far and the controls to load more.
 * @example
 * ```tsx
 * const { items, hasMore, loadMore } = useCursorQuery({
 *   queryKey: ['orders', status, firstPage.nextCursor],
 *   initialPage: firstPage,
 *   fetchPage: (cursor) => loadMoreOrders({ status, cursor }),
 *   getItemKey: (order) => order.number,
 * });
 * ```
 */
export function useCursorQuery<TItem>({
  queryKey,
  initialPage,
  fetchPage,
  getItemKey,
}: UseCursorQueryOptions<TItem>): UseCursorQueryResult<TItem> {
  const client = useQueryClient();
  const keyHash = hashKey(queryKey);

  // A list that was invalidated (an order changed, or a page read failed, which
  // marks it too) never comes back from the cache: it is dropped when this list
  // mounts or its key changes, never while it shows rows, so a list on screen
  // keeps what it has. Remembering the key in state is the way to react to a
  // changed key while rendering.
  const [seenKey, setSeenKey] = useState<string | null>(null);

  if (seenKey !== keyHash) {
    const cache = client.getQueryCache();
    const cached = cache.get(keyHash);

    setSeenKey(keyHash);

    if (cached?.state.isInvalidated) {
      cache.remove(cached);
    }
  }

  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: initialPage.nextCursor ?? "",
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: (last: CursorPage<TItem>) => last.nextCursor ?? undefined,
    enabled: false,
    gcTime: CURSOR_GC_MS,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const { data, fetchNextPage } = query;
  const loaded = useMemo(() => data?.pages ?? [], [data]);
  const items = useMemo(
    () =>
      dedupe(
        [initialPage.items, ...loaded.map((page) => page.items)].flat(),
        getItemKey,
      ),
    [initialPage.items, loaded, getItemKey],
  );
  const lastPage = loaded.at(-1);
  const hasMore =
    (lastPage ? lastPage.nextCursor : initialPage.nextCursor) !== null;
  const isLoadingMore = query.isFetching;
  const isBusy = isLoadingMore || !hasMore;
  const load = useCallback(() => {
    if (!isBusy) {
      void fetchNextPage();
    }
  }, [fetchNextPage, isBusy]);

  return {
    items,
    hasMore,
    isLoadingMore,
    isError: query.isError,
    loadedCount: lastPage?.items.length ?? 0,
    hasLoadedMore: loaded.length > 0,
    loadMore: load,
    retry: load,
  };
}
