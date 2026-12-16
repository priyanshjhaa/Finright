"use client";

import { useQuery, type QueryKey, type UseQueryOptions, type UseQueryResult } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

/**
 * While the server is streaming a page's data, the page's own queries hold off instead of asking
 * the API for the same thing. The gate opens when the streamed data has been applied, or after a
 * few seconds if it never arrives (then the query fetches as usual).
 */
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const MAX_WAIT_MS = 4000;

function open(prefix: string) {
  const t = pending.get(prefix);
  if (t === undefined) return;
  clearTimeout(t);
  pending.delete(prefix);
  emit();
}

/** Rendered before the page content, so its queries see the gate closed on their very first render. */
export function SeedGate({ prefix }: { prefix: string }) {
  if (typeof window !== "undefined" && !pending.has(prefix)) {
    pending.set(prefix, setTimeout(() => open(prefix), MAX_WAIT_MS));
  }
  return null;
}

/**
 * Rendered after the streamed data (inside the hydration boundary, or in its place on failure).
 * Opens on the next tick, after the boundary's own effect has written the data into the cache.
 */
export function SeedDone({ prefix }: { prefix: string }) {
  useEffect(() => {
    const t = setTimeout(() => open(prefix), 0);
    return () => clearTimeout(t);
  }, [prefix]);
  return null;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** True while server data for this query prefix is on its way. Pass `enabled: !waiting` to useQuery. */
export function useSeedPending(prefix: string) {
  const read = () => pending.has(prefix);
  return useSyncExternalStore(subscribe, read, read);
}

const noopSubscribe = () => () => {};

/**
 * useQuery for data a server seeder may stream in. It waits for the seed instead of fetching, and
 * during hydration it reports "no data yet", exactly what the server rendered, so React's check of
 * the server HTML passes. The data shows on the very next render. On later client-side visits
 * (no hydration) cached data shows immediately.
 */
export function useSeededQuery<TQueryFnData, TData = TQueryFnData, TQueryKey extends QueryKey = QueryKey>(
  prefix: string,
  options: UseQueryOptions<TQueryFnData, Error, TData, TQueryKey>,
): UseQueryResult<TData, Error> {
  const waiting = useSeedPending(prefix);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const q = useQuery({ ...options, enabled: !waiting });
  if (hydrated) return q;
  return { ...q, data: undefined, error: null, isError: false, isPlaceholderData: false } as UseQueryResult<TData, Error>;
}
