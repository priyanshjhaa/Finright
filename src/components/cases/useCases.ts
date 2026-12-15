"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import type { CaseSummary } from "@/lib/cases/repo";

/** Loads cases for a query string. State is only set from async callbacks (no cascading renders). */
export function useCases(query: string) {
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current;
    api<{ cases: CaseSummary[] }>(`/api/cases${query ? `?${query}` : ""}`)
      .then(({ cases }) => {
        if (id !== seq.current) return;
        setCases(cases);
        setError(null);
      })
      .catch((e) => {
        if (id === seq.current) setError(e instanceof ApiError ? e.message : "Couldn't load cases.");
      })
      .finally(() => {
        if (id === seq.current) setLoadedQuery(query);
      });
  }, [query, tick]);

  const reload = useCallback(() => { setError(null); setTick((t) => t + 1); }, []);
  return { cases, setCases, error, loading: loadedQuery !== query, reload };
}
