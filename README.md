# Rejection to Resolution

An internal tool for PF experts. Paste an EPFO claim-rejection remark and get:

- the likely **reason(s)**, each with a **confidence** level and the exact words that matched,
- **step-by-step fix**, **documents needed** and **who has to act** (member, employer or EPFO),
- a **case** you can track from rejection to payout on a list, a board and a dashboard.

**Live demo: [finright-six.vercel.app](https://finright-six.vercel.app)**. The expert console starts at [`/analyse`](https://finright-six.vercel.app/analyse). There is no login, so anyone with the link can move or edit the sample cases; they are restored every night (see [Demo protection](#demo-protection)).

It ships inside a redesigned Finright marketing site. Everything outside the expert console (`/analyse`, `/cases`, `/dashboard`, `/knowledge-base`) is a design mockup.

> **Demo with sample data. Fix steps to be verified by Finright experts.**
> Every case, name and number in the seed is fake. The knowledge base is compiled from public sources (listed in [`docs/SOURCES.md`](docs/SOURCES.md)) and has not yet been reviewed by Finright's experts.

---

## What it does

| Screen | Path | What you can do |
| --- | --- | --- |
| Decode | `/analyse` | Paste a remark (or **Try a sample**). See the reasons, confidence, evidence, fix steps, documents and who acts. Save it as a case. |
| Cases | `/cases` | Search by ref, masked name, remark or full UAN. Filter by stage, reason and expert. |
| Board | `/cases/board` | Drag cases between stages. Only valid next stages light up. Each card shows its document progress. |
| Case | `/cases/[id]` | Move the case, tick off its documents, assign an expert, write notes, read the full history. |
| Dashboard | `/dashboard` | Open cases, stuck cases, top reasons, stage spread. |
| Feedback | `/feedback` | Experts' answers to **"Was this right?"**: decoder accuracy, the reasons it names wrongly or misses, and each correction side by side. |
| Knowledge base | `/knowledge-base` | All 16 reasons with fix steps, documents, matching phrases and sources. Experts **sign off** or **flag** each fix step here. |
| Home | `/` | Marketing mockup with a **live** mini decoder that calls the real classifier. |

Stages: **Rejected → Docs pending → Ready to refile → Refiled → Settled**, plus **Escalated**. Escalating and reopening a settled case require a written reason.

## How it works

### Classifier (`src/lib/classifier`)

Rules first, AI only as a fallback, and the AI is never trusted blindly.

1. **Mask PII** (`src/lib/pii/mask.ts`). Aadhaar, UAN, bank account, phone, PAN, email and PF member IDs are masked *before* anything else sees the text. Masked text is all that is classified, shown, stored or sent to an LLM. Logs contain metadata only, never the text.
2. **Clean** (`normalize.ts`). Strips HTML, markdown, zero-width characters and odd Unicode, and folds spelling variants (`aadhar` → `aadhaar`).
3. **Match rules** (`rules.ts`) against the knowledge base:
   - *strong phrases*: real or near-real EPFO wording → **high** confidence
   - *Hindi / Hinglish phrases* → **medium**
   - *nearby word pairs*: a subject ("name", "नाम", "bank") within a few words of a problem ("not matching", "गलत", "match nahi") → **medium at most**
   - *keywords* alone → only "possible leads", never a diagnosis
   - small typos are tolerated (fuzzy matching).
4. **Optional AI fallback** (`llm.ts`) only when rules find nothing but the text looks like a rejection. The model may only answer with reason ids from the knowledge base, must quote evidence that really appears in the input, and is capped at medium confidence. Anything else is discarded. Timeouts, rate limits and missing keys fall back to rules with a visible note.
5. **Result**: `identified`, `needs_review` (only weak or vague hints), `no_reason_found`, or `invalid_input` (empty, too short, over 10,000 characters).

**Prompt injection** ("ignore previous instructions…", fake `</rejection_text>` tags, "SYSTEM:" lines, our own reason IDs typed into the text) is flagged in the UI. Those parts are left out before matching: the rules and the AI only see the rest of the text, and AI evidence must come from it. The expert still sees the full pasted text.

### Feedback loop (`src/lib/feedback`)

Under every result, experts answer **"Was this right?"** (or, when the decoder isn't sure, **"Do you know the right reason?"**) and pick the correct reasons. The remark is saved exactly as shown, cleaned and PII-masked (the server masks it again), with the decoder's answer and the expert's. Each answer is graded *right*, *partly right*, *wrong* or *missed*; answering again updates it. Corrections are the raw material for new matching phrases, and the best source of real EPFO wording.

### Expert sign-off on fix steps (`src/lib/signoff`)

Every fix step shows whether a Finright expert has checked it: **signed off** (who and when), **flagged** (with the expert's note, which outranks any approvals), or **not signed off yet**. Experts sign off or flag steps in the knowledge base; the decoder shows the same status under each step it suggests.

A sign-off is tied to a hash of the step's text, actor, verification level, sources and note. Editing any of those in the KB voids it, and the step shows **"Changed since … signed off. Needs a fresh sign-off"** until someone reviews the new wording. A step that only moves position keeps its sign-off. If the KB was redeployed while an expert had the page open, the server refuses the sign-off (409) instead of recording approval of wording they never saw. Notes are PII-masked. Signing off and flagging count against the write rate limit.

The KB's own *Official / Secondary / Needs expert verification* label is about the sources. Sign-off is a separate, human check and doesn't change that label.

### Knowledge base (`src/lib/kb`)

16 rejection reasons, each with matchers, fix steps (with actor and source), documents, who acts and typical turnaround. The schema is validated with Zod at load time, and a test fails if a reason has no strong phrase, cites an unknown source, or two reasons claim the same phrase.

### Client cache (`src/lib/client/queries.ts`)

Console pages read through TanStack Query. A page you've already opened shows its last data straight away and refreshes in the background (data under 30 seconds old isn't re-fetched at all). Hovering a nav tab or a case link loads its data in advance. Moves and edits write the server's copy of the case into every cached list and mark the dashboard for refresh, so a cached page never shows an old stage. The cache lives in memory only and is cleared when the tab closes.

**Data arrives with the page.** Each console page has a server "seeder" (`src/components/seed`) that queries the database while the page renders and streams the result into the cache inside the same response. So a first visit costs one round trip, not two (page, then API). Until that data lands, the page's own query waits instead of asking the API for the same thing, falling back to a normal fetch after 4 seconds. The seeder sits in its own Suspense hole, so on later visits cached data still shows at once and the streamed copy simply refreshes it.

### Cases (`src/lib/cases`)

- **Privacy**: member names and UANs are stored masked. The full UAN is kept only as a keyed hash (HMAC with `UAN_HASH_SECRET`) so you can search by it and catch duplicates.
- **Duplicates**: same UAN + same rejection (ignoring case, spacing and formatting) → warning, with an option to create anyway.
- **Concurrent edits**: every case has a version number. A stale edit is rejected with "changed by *name* after you opened it" and a button to load the latest version.
- **Transitions** are checked on the server. Every move is written to the case history.
- **Document checklist** (`documents.ts`): built from the documents each of the case's reasons lists in the knowledge base, one item per document even when several reasons need it, with any "only if…" condition shown. KB entries that say no document is needed are left out. Experts mark each item *Pending*, *Received* or *Not needed*, and can add their own items (names are PII-masked). Only changes are stored, so KB edits show up on existing cases. An item the case's reasons no longer need is kept for history but no longer counts.
- **Refile gate**: a case can't move to *Ready to refile* or *Refiled* while any document is pending. The server refuses the move and lists what's missing; the case page and board disable those moves and say why. Ticking documents doesn't change the case's version, so it never makes a colleague's notes edit conflict. Each change is logged in the history.

## Architecture

```
src/
  app/
    (site)/          marketing mockups: home, pricing, about, contact, pf-check
    (tool)/          expert console: analyse, cases, cases/board, cases/[id], dashboard, knowledge-base
    api/             classify, cases, cases/[id], cases/[id]/transition, cases/[id]/documents, dashboard, experts, feedback, signoffs, health
    not-found.tsx, error.tsx
  components/        site/, analyze/, cases/, dashboard/, kb/, ui/
  lib/
    classifier/      normalize, rules, fuzzy, injection, llm, index (classify)
    kb/              schema, reasons, sources
    pii/             mask
    cases/           repo (DB access), stages, pii (hash/mask)
    db/              Drizzle schema + client
scripts/seed.ts      18 fake cases across all stages
tests/               classifier, pii, stages, kb, feedback, signoff, documents (Vitest)
drizzle/             SQL migrations
```

- **Next.js 16** (App Router, Turbopack, Cache Components), **TypeScript**, **Tailwind CSS v4**
- **Postgres** with **Drizzle ORM** (`postgres-js`). Docker locally, Neon (via Vercel) in production
- **Zod** validates every API body and the knowledge base
- **@dnd-kit** for the board
- **Vitest** for unit tests
- Optional LLM through any OpenAI-compatible API (Groq or OpenAI)

## Run it locally

Needs Node 20+ and Docker.

```bash
npm install
cp .env.example .env.local     # set UAN_HASH_SECRET to any long random string
npm run db:up                  # Postgres 17 on localhost:5433
npm run db:migrate
npm run db:seed                # 18 fake cases; add -- --reset to wipe and reseed
npm run dev                    # http://localhost:3000
```

Open `/analyse` for the expert console.

```bash
npm test          # 163 unit tests
npm run lint
npm run build
```

### Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Local Docker URL, or the pooled production URL (set by the Vercel Neon integration) |
| `UAN_HASH_SECRET` | yes in production | Long random string. Keep it stable, or existing UAN search and duplicate checks stop matching |
| `LLM_PROVIDER` | no | `groq` (default) or `openai` |
| `LLM_API_KEY` | no | Leave empty for rules-only mode |
| `LLM_MODEL` | no | Overrides the default model (Groq: `openai/gpt-oss-120b`, OpenAI: `gpt-4o-mini`). Providers retire models, so if the AI note shows "HTTP 404", set this to a current one |
| `DEMO_MODE` | no | `true` turns on the nightly reset, which **wipes all cases** and restores the fake seed. Never set it where real cases live |
| `CRON_SECRET` | with `DEMO_MODE` | Long random string. Vercel sends it to the nightly cron; the reset refuses requests without it |

Without a database the decoder still works; case screens show a clear "database unavailable" message.

## Deploy (Vercel + Neon)

The Vercel build runs `scripts/prepare-db.ts` before `next build`. It applies migrations and seeds the fake demo cases (a no-op once cases exist). With no database connected it skips, so the first deploy still succeeds.

1. In Vercel, **Add New → Project**, import this GitHub repo and deploy.
2. In the project, **Storage → Create Database → Neon**, and connect it to all environments. This sets `DATABASE_URL`.
3. **Settings → Environment Variables**: add `UAN_HASH_SECRET` (for example the output of `openssl rand -hex 32`) and, optionally, the `LLM_*` variables.
4. **Deployments → Redeploy**. The build log shows "Migrations applied" and "Seeded 4 experts and 18 cases".
5. Open `/api/health`. It should show `"database": "ok"`.

Any Postgres works (Supabase too): set `DATABASE_URL` to its pooled connection string, and `DATABASE_URL_UNPOOLED` to a direct one for migrations if available.

## Demo protection

The live demo is public, so it guards itself:

- **Rate limits** (`src/lib/ratelimit.ts`), counted in Postgres so they hold across serverless instances, per visitor (a keyed hash of the IP, never the raw IP):
  - decoder: 30 requests a minute
  - AI fallback: 20 calls an hour per visitor and 500 a day site-wide, to protect the LLM quota. Over the limit, decoding continues rules-only with a note.
  - case creates, edits, moves, document updates, feedback answers and step sign-offs: 40 per 10 minutes
  
  Over a limit, the API answers 429 with a "please wait" message and `Retry-After`. If the database is unreachable, limits fail open so decoding keeps working.
- **Nightly reset** (`/api/cron/reset-demo`, scheduled in `vercel.json` for about 02:00 IST). It restores the 18 seeded cases, 6 sample feedback answers and 18 sample step sign-offs in one transaction and prunes old rate-limit counters. It only runs when `DEMO_MODE=true` and the request carries `CRON_SECRET`. Otherwise it returns 404 or 401.

## Limitations

- **Not verified by experts yet.** Fix steps, documents and timelines come from public sources and need review by Finright's PF experts before real use. Timelines are marked as estimates.
- **No real EPFO remarks in the test set.** Wording was compiled from public sources, and the Hindi and Hinglish examples were written for this demo. Real, anonymised remarks would be the best way to tune it.
- **No login.** "Acting as" is a dropdown, not authentication. Anyone with the link can read and change the demo cases, within the rate limits; the nightly reset undoes it.
- **Rules cover 16 reasons.** Unusual remarks fall to "needs review" or, if configured, the AI fallback, which is capped at medium confidence.
- **PII masking is pattern-based.** It catches common Indian ID formats but not, for example, names written inside the remark.
- **Marketing pages are mockups.** Forms on Check my PF and Contact send nothing.
