import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/** How long a read counts as fresh when the app does not say. */
const DEFAULT_STALE_MS = 5 * 60 * 1000;

/** Props of `DataQueryProvider`. */
export interface DataQueryProviderProps {
  /** The part of the app that reads through `useDataQuery` and `useCursorQuery`. */
  children?: ReactNode;
  /** How long a read counts as fresh, in milliseconds. Defaults to five minutes. */
  staleMs?: number;
}

/**
 * Mounts the in-memory cache the hooks of this package read through, so an app
 * never imports `@tanstack/react-query` itself. It adds no element. A read does
 * not retry by itself and does not refetch on window focus: a failed read waits
 * for the reader to ask again. The cache is never persisted; what it holds can
 * be personal, so do not add persistence or devtools in production.
 *
 * @param props The app and the freshness window.
 * @example
 * ```tsx
 * <DataQueryProvider>
 *   <App />
 * </DataQueryProvider>
 * ```
 */
export function DataQueryProvider({
  children,
  staleMs = DEFAULT_STALE_MS,
}: DataQueryProviderProps) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            staleTime: staleMs,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
