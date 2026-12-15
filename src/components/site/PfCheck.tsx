"use client";

import { useRef, useState } from "react";
import { Field, Input, Select, SubmitButton } from "./fields";
import { Arrow, ButtonLink, Check } from "./ui";

type Status = "ok" | "action" | "employer";

const CHECKS: { label: string; detail: string; status: Status }[] = [
  { label: "UAN active", detail: "Activated and linked to your mobile number", status: "ok" },
  { label: "Aadhaar linked", detail: "Verified against your UAN", status: "ok" },
  { label: "Bank account verified", detail: "Account ••7310 seeded and approved", status: "ok" },
  { label: "Name differs between member IDs", detail: "“Rohan S. Kulkarni” vs “Rohan Kulkarni” — likely to cause a rejection", status: "action" },
  { label: "Date of exit missing", detail: "Your 2021 employer never marked your exit", status: "employer" },
  { label: "Two member IDs not merged", detail: "Transfer needed before a final settlement", status: "action" },
];

const BADGE: Record<Status, { text: string; cls: string }> = {
  ok: { text: "Looks good", cls: "bg-sage-soft text-sage" },
  action: { text: "Needs a fix", cls: "bg-clay-soft text-clay" },
  employer: { text: "Employer must act", cls: "bg-accent-soft text-accent" },
};

export function PfCheck() {
  const [shown, setShown] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  return (
    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
      <form
        className="h-fit space-y-5 rounded-3xl border border-line bg-white p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          setShown(true);
          requestAnimationFrame(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }}
      >
        <div>
          <p className="font-serif text-2xl text-ink">Start your free check</p>
          <p className="mt-1 text-sm text-muted">Takes about two minutes. No documents needed.</p>
        </div>
        <Field label="Your UAN" hint="12-digit number on your payslip or PF passbook.">
          <Input inputMode="numeric" autoComplete="off" placeholder="1001 0000 0000" maxLength={14} />
        </Field>
        <Field label="Mobile number linked to UAN">
          <Input inputMode="tel" autoComplete="off" placeholder="98xxx xxxxx" maxLength={11} />
        </Field>
        <Field label="What do you want to do?">
          <Select defaultValue="withdraw">
            <option value="withdraw">Withdraw my full PF</option>
            <option value="partial">Take a partial advance</option>
            <option value="transfer">Transfer to my new employer</option>
            <option value="rejected">Fix a rejected claim</option>
          </Select>
        </Field>
        <SubmitButton>
          See my PF report <Arrow />
        </SubmitButton>
        <p className="text-xs leading-relaxed text-muted">
          Design demo: nothing you type here is sent or stored. You&apos;ll see a sample report.
        </p>
      </form>

      <div ref={reportRef} className="scroll-mt-24">
        <div className={`rounded-3xl border border-line bg-white p-6 transition-opacity duration-500 sm:p-8 ${shown ? "opacity-100" : "opacity-60"}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-muted">PF health report · {shown ? "Sample" : "Preview"}</p>
              <p className="mt-1 font-serif text-2xl text-ink">Rohan K.</p>
            </div>
            <span className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">3 employers · 9 yrs</span>
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl bg-paper p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted">Estimated balance</p>
              <p className="mt-1 font-serif text-3xl tracking-tight text-ink">₹6,48,900</p>
            </div>
            <div>
              <p className="text-xs text-muted">Withdrawable once fixed</p>
              <p className="mt-1 font-serif text-3xl tracking-tight text-sage">₹6,48,900</p>
            </div>
          </div>

          <ul className="mt-6 divide-y divide-line">
            {CHECKS.map((c) => (
              <li key={c.label} className="flex items-start gap-4 py-3.5">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${c.status === "ok" ? "bg-sage-soft text-sage" : "bg-clay-soft text-clay"}`}>
                  {c.status === "ok" ? <Check className="h-3 w-3" /> : <span className="text-xs font-semibold">!</span>}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{c.label}</p>
                  <p className="mt-0.5 text-sm text-muted">{c.detail}</p>
                </div>
                <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs sm:inline ${BADGE[c.status].cls}`}>{BADGE[c.status].text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-line p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-soft">
              <span className="font-medium text-ink">3 issues</span> would likely get your claim rejected today.
            </p>
            <ButtonLink href="/contact" className="shrink-0">
              Fix them with an expert
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
