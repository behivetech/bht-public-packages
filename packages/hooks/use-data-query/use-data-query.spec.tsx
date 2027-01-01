import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataQueryProvider } from "./data-query-provider.js";
import {
  useCursorQuery,
  useDataQuery,
  useInvalidateData,
  type CursorPage,
} from "./use-data-query.js";

const wrapper = () => {
  const client = new QueryClient();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return Wrapper;
};

const page = (
  items: number[],
  nextCursor: string | null,
): CursorPage<number> => ({ items, nextCursor });

const options = (
  fetchPage: (cursor: string) => Promise<CursorPage<number>>,
  initialPage = page([1, 2], "2"),
) => ({
  queryKey: ["list", initialPage.nextCursor],
  initialPage,
  fetchPage,
  getItemKey: (item: number) => item,
});

describe("useDataQuery", () => {
  it("reads a value and reports it", async () => {
    const { result } = renderHook(
      () => useDataQuery({ queryKey: ["a"], queryFn: async () => "hello" }),
      { wrapper: wrapper() },
    );

    await waitFor(() => expect(result.current.data).toBe("hello"));
    expect(result.current.isError).toBe(false);
  });

  it("holds the read while it is disabled", () => {
    const queryFn = vi.fn(async () => "x");

    renderHook(
      () => useDataQuery({ queryKey: ["b"], queryFn, enabled: false }),
      {
        wrapper: wrapper(),
      },
    );

    expect(queryFn).not.toHaveBeenCalled();
  });

  it("reads again on the schedule it is given and stops when disabled", async () => {
    vi.useFakeTimers();
    const queryFn = vi.fn(async () => "x");
    const { rerender } = renderHook(
      ({ enabled }) =>
        useDataQuery({
          queryKey: ["poll"],
          queryFn,
          enabled,
          refetchInterval: () => 1000,
        }),
      { wrapper: wrapper(), initialProps: { enabled: true } },
    );

    await act(() => vi.advanceTimersByTimeAsync(3100));
    const reads = queryFn.mock.calls.length;

    expect(reads).toBeGreaterThanOrEqual(3);

    rerender({ enabled: false });
    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(queryFn).toHaveBeenCalledTimes(reads);
    vi.useRealTimers();
  });
});

describe("useCursorQuery", () => {
  it("shows the first page at once and reads nothing until asked", () => {
    const fetchPage = vi.fn(async () => page([3], null));
    const { result } = renderHook(() => useCursorQuery(options(fetchPage)), {
      wrapper: wrapper(),
    });

    expect(result.current.items).toEqual([1, 2]);
    expect(result.current.hasMore).toBe(true);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("loads the next page from the cursor and appends it", async () => {
    const fetchPage = vi.fn(async () => page([3, 4], null));
    const { result } = renderHook(() => useCursorQuery(options(fetchPage)), {
      wrapper: wrapper(),
    });

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.items).toEqual([1, 2, 3, 4]));

    expect(fetchPage).toHaveBeenCalledWith("2");
    expect(result.current.hasMore).toBe(false);
    expect(result.current.loadedCount).toBe(2);
  });

  it("keeps a row once when two pages hold it", async () => {
    const { result } = renderHook(
      () => useCursorQuery(options(async () => page([2, 3], null))),
      { wrapper: wrapper() },
    );

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.items).toEqual([1, 2, 3]));
  });

  it("makes no further read once the last page is loaded", async () => {
    const fetchPage = vi.fn(async () => page([3], null));
    const { result } = renderHook(() => useCursorQuery(options(fetchPage)), {
      wrapper: wrapper(),
    });

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.hasMore).toBe(false));
    act(() => result.current.loadMore());

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("keeps the loaded rows on a failed page and retries the same cursor", async () => {
    const fetchPage = vi
      .fn<(cursor: string) => Promise<CursorPage<number>>>()
      .mockResolvedValueOnce(page([3], "3"))
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(page([4], null));
    const { result } = renderHook(() => useCursorQuery(options(fetchPage)), {
      wrapper: wrapper(),
    });

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.items).toEqual([1, 2, 3]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.items).toEqual([1, 2, 3]);

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items).toEqual([1, 2, 3, 4]));

    expect(fetchPage).toHaveBeenLastCalledWith("3");
    expect(result.current.isError).toBe(false);
  });

  it("has nothing to load when the first page is the whole list", () => {
    const fetchPage = vi.fn(async () => page([9], null));
    const { result } = renderHook(
      () => useCursorQuery(options(fetchPage, page([1], null))),
      { wrapper: wrapper() },
    );

    act(() => result.current.loadMore());

    expect(result.current.hasMore).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });
});

describe("useInvalidateData", () => {
  const setup = () => {
    const client = new QueryClient();
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    return { client, Wrapper };
  };

  it("removes the lists nobody is looking at under the prefix and keeps the rest", async () => {
    const { client, Wrapper } = setup();
    const list = renderHook(
      () => useCursorQuery(options(async () => page([3], null))),
      { wrapper: Wrapper },
    );

    act(() => list.result.current.loadMore());
    await waitFor(() => expect(list.result.current.items).toEqual([1, 2, 3]));
    list.unmount();
    client.setQueryData(["other"], "kept");

    const { result } = renderHook(() => useInvalidateData(), {
      wrapper: Wrapper,
    });

    act(() => result.current(["list"]));

    expect(client.getQueryData(["list", "2"])).toBeUndefined();
    expect(client.getQueryData(["other"])).toBe("kept");
  });

  it("keeps the rows of a list that is mounted while it runs", async () => {
    const { client, Wrapper } = setup();
    const { result } = renderHook(
      () => ({
        list: useCursorQuery(options(async () => page([3], null))),
        invalidate: useInvalidateData(),
      }),
      { wrapper: Wrapper },
    );

    act(() => result.current.list.loadMore());
    await waitFor(() => expect(result.current.list.items).toEqual([1, 2, 3]));
    act(() => result.current.invalidate(["list"]));

    expect(result.current.list.items).toEqual([1, 2, 3]);
    expect(client.getQueryData(["list", "2"])).toBeDefined();
  });

  it("keeps the loaded pages when it is not called", async () => {
    const { client, Wrapper } = setup();
    const list = renderHook(
      () => useCursorQuery(options(async () => page([3], null))),
      { wrapper: Wrapper },
    );

    act(() => list.result.current.loadMore());
    await waitFor(() => expect(list.result.current.items).toEqual([1, 2, 3]));
    list.unmount();

    expect(client.getQueryData(["list", "2"])).toBeDefined();
  });
});

describe("DataQueryProvider", () => {
  it("gives its children the hooks without the app importing the query library", async () => {
    const { result } = renderHook(
      () => useDataQuery({ queryKey: ["p"], queryFn: async () => "ok" }),
      { wrapper: DataQueryProvider },
    );

    await waitFor(() => expect(result.current.data).toBe("ok"));
  });
});

describe("the cache of a cursor list", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const loadAndUnmount = async (client: QueryClient) => {
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const list = renderHook(
      () => ({
        list: useCursorQuery(options(async () => page([3], null))),
        invalidate: useInvalidateData(),
      }),
      { wrapper: Wrapper },
    );

    act(() => list.result.current.list.loadMore());
    await waitFor(() =>
      expect(list.result.current.list.items).toEqual([1, 2, 3]),
    );

    return { list, Wrapper };
  };

  it("starts from the first page after the list was invalidated while mounted", async () => {
    const client = new QueryClient();
    const { list, Wrapper } = await loadAndUnmount(client);

    act(() => list.result.current.invalidate(["list"]));
    list.unmount();

    const again = renderHook(
      () => useCursorQuery(options(async () => page([3], null))),
      { wrapper: Wrapper },
    );

    expect(again.result.current.items).toEqual([1, 2]);
    expect(again.result.current.hasMore).toBe(true);
  });

  it("keeps the rows of a list that is invalidated while mounted, also on a rerender", async () => {
    const client = new QueryClient();
    const { list } = await loadAndUnmount(client);

    act(() => list.result.current.invalidate(["list"]));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    list.rerender();

    expect(list.result.current.list.items).toEqual([1, 2, 3]);
    expect(client.getQueryData(["list", "2"])).toBeDefined();
  });

  it("restores the loaded pages on coming back when nothing was invalidated", async () => {
    const client = new QueryClient();
    const { list, Wrapper } = await loadAndUnmount(client);

    list.unmount();

    const again = renderHook(
      () => useCursorQuery(options(async () => page([3], null))),
      { wrapper: Wrapper },
    );

    expect(again.result.current.items).toEqual([1, 2, 3]);
  });

  it("keeps the pages for 30 seconds after the list unmounts and no longer", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const client = new QueryClient();
    const { list } = await loadAndUnmount(client);

    list.unmount();
    vi.advanceTimersByTime(29_000);

    expect(client.getQueryData(["list", "2"])).toBeDefined();

    vi.advanceTimersByTime(2000);

    expect(client.getQueryData(["list", "2"])).toBeUndefined();
  });
});
