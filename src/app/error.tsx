"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/site/StatusPage";
import { ButtonLink } from "@/components/site/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Name and digest only: messages can contain user input.
    console.error("[page error]", error.name, error.digest ?? "");
  }, [error]);

  return (
    <StatusPage
      code="Something went wrong"
      title={<>This screen <em className="text-accent">didn&apos;t load.</em></>}
      actions={
        <>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-soft"
          >
            Try again
          </button>
          <ButtonLink href="/" variant="secondary">Go to home</ButtonLink>
        </>
      }
    >
      Please try again. If it keeps happening, the case database may be offline; decoding a rejection still works without it.
      {error.digest && <span className="mt-3 block text-xs text-muted">Reference: {error.digest}</span>}
    </StatusPage>
  );
}
