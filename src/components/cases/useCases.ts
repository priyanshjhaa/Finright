"use client";

import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useSeededQuery } from "@/components/seed/gate";
import { ApiError } from "@/lib/client/api";
import { casesQuery } from "@/lib/client/queries";
import type { CaseSummary } from "@/lib/cases/repo";

/**
 * Cases for a filter query string, from the shared cache. A revisit shows the cached list at once
 * and refreshes in the background; changing filters keeps the old list (dimmed) until the new one arrives.
 */
export function useCases(query: string) {
  const qc = useQueryClient();
  const opts = casesQuery(query);
  const q = useSeededQuery("cases", { ...opts, placeholderData: keepPreviousData });

  const setCases = useCallback(
    (next: CaseSummary[] | null | ((cs: CaseSummary[] | null) => CaseSummary[] | null)) =>
      qc.setQueryData<CaseSummary[]>(opts.queryKey, (cs) => (typeof next === "function" ? next(cs ?? null) : next) ?? undefined),
    [qc, opts.queryKey],
  );
  const { refetch } = q;
  const reload = useCallback(() => { refetch(); }, [refetch]);

  return {
    cases: q.data ?? null,
    setCases,
    // Only a failed first load is an error; a failed background refresh keeps showing the cached list.
    error: q.isError && !q.data ? (q.error instanceof ApiError ? q.error.message : "Couldn't load cases.") : null,
    loading: q.isPlaceholderData,
    reload,
  };
}
