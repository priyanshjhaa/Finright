import type { Metadata } from "next";
import { FeedbackReview } from "@/components/feedback/FeedbackReview";
import { SeedFeedback } from "@/components/seed/Seeds";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Feedback" };

export default function FeedbackPage() {
  const reasons = kb.reasons.map((r) => ({ id: r.id, displayName: r.displayName }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Decoder feedback</h1>
        <p className="text-sm text-slate-600">
          Experts&apos; answers to &ldquo;Was this right?&rdquo;. Use the corrections to add matching phrases to the knowledge base.
        </p>
      </div>
      <SeedFeedback />
      <FeedbackReview reasons={reasons} />
    </div>
  );
}
