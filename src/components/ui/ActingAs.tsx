"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/client/api";

export interface Expert { id: string; name: string; initials: string }
interface Ctx {
  experts: Expert[];
  actorId: string | null;
  setActorId: (id: string) => void;
  expertName: (id: string | null | undefined) => string | null;
  status: "loading" | "ready" | "error";
}

const ActingAsContext = createContext<Ctx | null>(null);
const KEY = "r2r.actingAs";

export function ActingAsProvider({ children }: { children: ReactNode }) {
  const [experts, setExperts] = useState<Expert[]>([]);
  const [actorId, setActor] = useState<string | null>(null);
  const [status, setStatus] = useState<Ctx["status"]>("loading");

  useEffect(() => {
    api<{ experts: Expert[] }>("/api/experts")
      .then(({ experts }) => {
        setExperts(experts);
        const saved = localStorage.getItem(KEY);
        setActor(experts.some((e) => e.id === saved) ? saved : experts[0]?.id ?? null);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const setActorId = useCallback((id: string) => {
    setActor(id);
    localStorage.setItem(KEY, id);
  }, []);
  const expertName = useCallback(
    (id: string | null | undefined) => (id ? experts.find((e) => e.id === id)?.name ?? null : null),
    [experts],
  );
  const value = useMemo(() => ({ experts, actorId, setActorId, expertName, status }), [experts, actorId, setActorId, expertName, status]);
  return <ActingAsContext.Provider value={value}>{children}</ActingAsContext.Provider>;
}

export function useActingAs() {
  const c = useContext(ActingAsContext);
  if (!c) throw new Error("useActingAs outside provider");
  return c;
}

export function ActingAsPicker() {
  const { experts, actorId, setActorId, status } = useActingAs();
  if (status === "loading") return <span className="h-8 w-36 rounded-full bg-slate-100 animate-pulse" aria-label="Loading experts" />;
  if (status === "error" || !experts.length)
    return <span className="text-xs text-rose-700" title="Case database unavailable">Experts unavailable</span>;
  return (
    <label className="flex items-center gap-2 text-xs text-slate-500">
      <span className="hidden sm:inline lg:hidden xl:inline">Acting as</span>
      <select
        value={actorId ?? ""}
        onChange={(e) => setActorId(e.target.value)}
        className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100"
        aria-label="Acting as expert"
      >
        {experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
    </label>
  );
}
