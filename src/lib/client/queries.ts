"use client";

import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { Expert } from "@/components/ui/ActingAs";
import type { CaseDetail, CaseSummary } from "@/lib/cases/repo";
import type { Stage } from "@/lib/cases/stages";
import type { FeedbackOverview } from "@/lib/feedback/repo";
import type { SignoffOverview } from "@/lib/signoff/types";
import { api } from "./api";
import { keys } from "./keys";

export interface DashboardStats {
  stageCounts: Record<Stage, number>;
  topReasons: { reasonId: string; count: number }[];
  totals: { total: number; open: number; unassigned: number; stale: number; settled30: number };
}

/**
 * Every console read goes through these, so a page visited before renders from cache at once
 * and refreshes in the background. Keys are shared: the list and the board use the same
 * ["cases", qs] entry when their filters match.
 */
export const casesQuery = (qs: string) =>
  queryOptions({
    queryKey: keys.cases(qs),
    queryFn: () => api<{ cases: CaseSummary[] }>(`/api/cases${qs ? `?${qs}` : ""}`).then((r) => r.cases),
  });

export const caseQuery = (id: string) =>
  queryOptions({ queryKey: keys.case(id), queryFn: () => api<CaseDetail>(`/api/cases/${id}`) });

export const dashboardQuery = () =>
  queryOptions({ queryKey: keys.dashboard(), queryFn: () => api<DashboardStats>("/api/dashboard") });

export const feedbackQuery = (onlyCorrections: boolean) =>
  queryOptions({
    queryKey: keys.feedback(onlyCorrections),
    queryFn: () => api<FeedbackOverview>(`/api/feedback?corrections=${onlyCorrections ? 1 : 0}`),
  });

export const signoffsQuery = () =>
  queryOptions({ queryKey: keys.signoffs(), queryFn: () => api<SignoffOverview>("/api/signoffs") });

export const expertsQuery = () =>
  queryOptions({
    queryKey: keys.experts(),
    queryFn: () => api<{ experts: Expert[] }>("/api/experts").then((r) => r.experts),
    staleTime: 10 * 60_000,
  });

/**
 * After a move or edit: put the server's copy of the case into every cached view of it, then mark
 * lists and the dashboard stale so they re-check on next view. A filtered list (say, stage=REJECTED)
 * may no longer contain the case; the background refetch fixes that without a loading state.
 */
export function applyCaseUpdate(qc: QueryClient, updated: CaseDetail) {
  qc.setQueryData(caseQuery(updated.id).queryKey, updated);
  qc.setQueriesData<CaseSummary[]>({ queryKey: ["cases"] }, (list) =>
    list?.map((c) =>
      c.id === updated.id
        ? {
            ...c, stage: updated.stage, version: updated.version, updatedAt: updated.updatedAt,
            stageChangedAt: updated.stageChangedAt, assignedExpertId: updated.assignedExpertId, docs: updated.docs,
          }
        : c,
    ),
  );
  qc.invalidateQueries({ queryKey: ["cases"], refetchType: "none" });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
}

/** A new case changes every list and the dashboard. */
export function afterCaseCreated(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["cases"] });
  qc.invalidateQueries({ queryKey: ["dashboard"] });
}
