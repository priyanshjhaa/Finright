"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/client/api";
import type { SignoffOverview } from "@/lib/signoff/types";

type Snapshot =
  | { status: "loading"; data: null }
  | { status: "ready"; data: SignoffOverview }
  | { status: "error"; data: null };

// One shared copy per page, so every step line and the stats tile agree after a change.
let snap: Snapshot = { status: "loading", data: null };
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function setSignoffs(data: SignoffOverview) {
  snap = { status: "ready", data };
  emit();
}

function load() {
  inflight ??= api<SignoffOverview>("/api/signoffs")
    .then(setSignoffs)
    .catch(() => {
      snap = { status: "error", data: null };
      emit();
    })
    .finally(() => {
      inflight = null;
    });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const loadingSnap: Snapshot = { status: "loading", data: null };

export function useSignoffs(): Snapshot {
  const s = useSyncExternalStore(subscribe, () => snap, () => loadingSnap);
  useEffect(() => {
    if (snap.status !== "ready") load();
  }, []);
  return s;
}
