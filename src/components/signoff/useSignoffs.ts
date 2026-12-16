"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { signoffsQuery } from "@/lib/client/queries";
import { useSeededQuery } from "@/components/seed/gate";
import type { SignoffOverview } from "@/lib/signoff/types";

type Snapshot =
  | { status: "loading"; data: null }
  | { status: "ready"; data: SignoffOverview }
  | { status: "error"; data: null };

/** Sign-off status from the shared cache, so every step line and the stats tile agree. */
export function useSignoffs(): Snapshot {
  const { data, isError } = useSeededQuery("signoffs", signoffsQuery());
  if (data) return { status: "ready", data };
  return isError ? { status: "error", data: null } : { status: "loading", data: null };
}

/** The API returns the full overview after a change: drop it straight into the cache. */
export function useSetSignoffs() {
  const qc = useQueryClient();
  return useCallback((d: SignoffOverview) => qc.setQueryData(signoffsQuery().queryKey, d), [qc]);
}
