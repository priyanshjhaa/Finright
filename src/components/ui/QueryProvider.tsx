"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiError } from "@/lib/client/api";

/**
 * One cache for the whole console, kept in memory while the expert moves between pages.
 * - Data younger than 30 s is shown without asking the server again.
 * - Older data is still shown at once, and quietly refreshed in the background.
 * - Unused entries are dropped after 30 minutes. Nothing is stored on disk.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 30 * 60_000,
            refetchOnWindowFocus: true,
            // Retry once on network or server errors; a 4xx won't change on retry.
            retry: (count, e) => count < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
