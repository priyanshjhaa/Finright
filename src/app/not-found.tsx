import type { Metadata } from "next";
import { StatusPage } from "@/components/site/StatusPage";
import { ButtonLink } from "@/components/site/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title={<>This page <em className="text-accent">isn&apos;t here.</em></>}
      actions={
        <>
          <ButtonLink href="/">Go to home</ButtonLink>
          <ButtonLink href="/cases" variant="secondary">Open cases</ButtonLink>
        </>
      }
    >
      The link may be old or mistyped. If you were looking for a case, it may have been removed.
    </StatusPage>
  );
}
