import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { kb } from "@/lib/kb";

export const metadata: Metadata = { title: "Dashboard · Rejection to Resolution" };

export default function DashboardPage() {
  const reasons = kb.reasons.map((r) => ({ id: r.id, displayName: r.displayName }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-slate-600">Where cases are, and what&apos;s causing rejections. Click any number or bar to see those cases.</p>
      </div>
      <Dashboard reasons={reasons} />
    </div>
  );
}
