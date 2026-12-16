import { dehydrate, HydrationBoundary, QueryClient, type QueryKey } from "@tanstack/react-query";
import { connection } from "next/server";
import { Suspense } from "react";
import { parseListQuery } from "@/lib/cases/filters";
import { dashboardStats, getCase, listCases, listExperts } from "@/lib/cases/repo";
import { boardQs, keys } from "@/lib/client/keys";
import { feedbackOverview } from "@/lib/feedback/repo";
import { signoffOverview } from "@/lib/signoff/repo";
import { SeedDone, SeedGate } from "./gate";

/**
 * Server "seeders": each one queries the database while the page is being rendered and streams the
 * result into the browser's query cache, in the same response as the page. A first visit therefore
 * needs one round trip instead of two (page, then API call). They sit in their own Suspense hole with
 * no fallback, so the static page shell and any cached data still show at once on later visits.
 * If the database fails they render nothing and the page falls back to fetching on its own.
 */
type Load = () => Promise<[QueryKey, unknown][]>;

async function Hydrate({ prefix, load }: { prefix: string; load: Load }) {
  await connection();
  let entries: [QueryKey, unknown][];
  try {
    entries = await load();
  } catch {
    return <SeedDone prefix={prefix} />;
  }
  const qc = new QueryClient();
  for (const [key, data] of entries) qc.setQueryData(key, data);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <SeedDone prefix={prefix} />
    </HydrationBoundary>
  );
}

/** `prefix` is the first part of the cache key; queries under it wait for this data (see gate.tsx). */
const Seed = ({ prefix, load }: { prefix: string; load: Load }) => (
  <>
    <SeedGate prefix={prefix} />
    <Suspense fallback={null}>
      <Hydrate prefix={prefix} load={load} />
    </Suspense>
  </>
);

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Rebuilds the query string the browser sees, in the same order, so the cache keys match. */
async function toQs(searchParams: SearchParams) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    for (const one of Array.isArray(v) ? v : v === undefined ? [] : [v]) sp.append(k, one);
  }
  return sp;
}

async function casesEntry(qs: string): Promise<[QueryKey, unknown][]> {
  const f = parseListQuery(new URLSearchParams(qs));
  return f.success ? [[keys.cases(qs), await listCases(f.data)]] : [];
}

export const SeedCases = ({ searchParams }: { searchParams: SearchParams }) => (
  <Seed prefix="cases" load={async () => casesEntry((await toQs(searchParams)).toString())} />
);

export const SeedBoard = ({ searchParams }: { searchParams: SearchParams }) => (
  <Seed prefix="cases" load={async () => casesEntry(boardQs((await toQs(searchParams)).toString()))} />
);

export const SeedDashboard = () => <Seed prefix="dashboard" load={async () => [[keys.dashboard(), await dashboardStats()]]} />;

export const SeedCase = ({ id }: { id: string }) => (
  <Seed prefix="case" load={async () => [[keys.case(id), await getCase(id)]]} />
);

export const SeedFeedback = () => (
  <Seed prefix="feedback" load={async () => [[keys.feedback(true), await feedbackOverview({ onlyCorrections: true })]]} />
);

export const SeedSignoffs = () => <Seed prefix="signoffs" load={async () => [[keys.signoffs(), await signoffOverview()]]} />;

export const SeedExperts = () => <Seed prefix="experts" load={async () => [[keys.experts(), await listExperts()]]} />;
