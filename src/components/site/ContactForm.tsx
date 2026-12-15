"use client";

import { useState } from "react";
import { Field, Input, Select, SubmitButton, Textarea } from "./fields";
import { Check } from "./ui";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-3xl border border-line bg-white p-8">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-soft text-sage">
          <Check />
        </span>
        <p className="font-serif text-2xl text-ink">Thanks — we&apos;ll call you back.</p>
        <p className="text-sm text-muted">This is a design demo, so nothing was actually sent.</p>
        <button type="button" onClick={() => setSent(false)} className="mt-2 text-sm text-accent underline-offset-4 hover:underline">
          Fill it again
        </button>
      </div>
    );
  }

  return (
    <form
      className="space-y-5 rounded-3xl border border-line bg-white p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name">
          <Input autoComplete="off" placeholder="First name is fine" />
        </Field>
        <Field label="Phone">
          <Input inputMode="tel" autoComplete="off" placeholder="98xxx xxxxx" />
        </Field>
      </div>
      <Field label="What's going on?">
        <Select defaultValue="rejected">
          <option value="rejected">My claim was rejected</option>
          <option value="stuck">My claim is stuck in processing</option>
          <option value="transfer">I need to transfer old PF</option>
          <option value="other">Something else</option>
        </Select>
      </Field>
      <Field label="Anything we should know?" hint="If you have the rejection remark, paste it here.">
        <Textarea placeholder="e.g. “Date of exit not available in records”" />
      </Field>
      <SubmitButton>Request a callback</SubmitButton>
    </form>
  );
}
