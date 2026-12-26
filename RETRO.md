# Retrospective

## 1. The hardest bug you hit, and how you found it

The hardest bug was the live lead form on Vercel returning `storage_error` while all local checks (lint, typecheck, 40 tests, `next build`) passed. 

What I suspected first: the application code in `saveLead()`, or a Zod schema mismatch on the payload. I checked the route and schema, then suspected Supabase row-level security and permissions. I ran a privilege query in the Supabase SQL editor (`has_table_privilege`) and confirmed `service_role` had both `INSERT` and `SELECT` as `true`, while `anon` and `authenticated` were `false`.

What I tried next: because `/api/leads` was catching the Supabase error and returning a generic `storage_error`, I patched `LeadCaptureForm.tsx` and `/api/leads/route.ts` to surface the actual error detail to the UI. That immediately showed `Invalid path specified in request URL`. 

What worked: that pointed directly to `NEXT_PUBLIC_SUPABASE_URL` ending in `/rest/v1`. The Supabase JS client automatically appends `/rest/v1`, so the request path became `/rest/v1/rest/v1/leads`. I added a URL-origin guard in `createServiceClient()` using `new URL(rawUrl).origin` and updated the Vercel environment variable to the bare Project URL (`https://sziedawvgaqhopwucnnb.supabase.co`). A second diagnostic pass caught that the key initially pasted into Vercel was `sb_publishable_...` (public key) instead of `sb_secret_...` (service role secret). Fixing the URL origin, switching to the secret key, and redeploying resolved it.

## 2. A decision you reversed during the week

I initially defined the plain-English intake schema enums directly inside `lib/intake/schema.ts` with names like `classification_extraction`, `code_generation`, and `must_stay_frontier`. When wiring the parsed output into `calculateWorkload`, I read `lib/engine/types.ts` and saw the engine actually used `TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic"` and `QualityRequirement = "frontier" | "good_enough" | "cheapest"`.

What changed my mind: writing a mapping layer between the intake schema and the engine types would have added another surface area for silent bugs and drift. Instead, I reversed the decision and made `lib/intake/schema.ts` import `TaskType` and `QualityRequirement` directly from `../engine/types`, using `as const satisfies readonly TaskType[]` on the Zod enum arrays. Now if anyone edits the engine union and forgets the intake array, TypeScript fails at compile time. I also made `parseIntake` cross-check `modelId` against `MODELS` in `lib/pricing/models.ts` and verify the provider matches, rejecting hallucinated model IDs (`unknown_model`).

## 3. How your intake prompt evolved

One input that broke an early version of the prompt was a single sentence describing two distinct jobs: *"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."* The early prompt produced only one workload line and sometimes treated "40k chats" as token volume instead of request count.

How I fixed it:
1. Added explicit rules to `buildIntakeSystemPrompt`: `"40k chats a month" means requestsPerMonth = 40000 and nothing else` and `"If one sentence describes two jobs, return two lines."`
2. Injected the actual model catalogue from `lib/pricing/models.ts` (id, provider, name, tier) into the system prompt so the model could only pick real internal IDs instead of inventing `gpt-4-turbo-class`.
3. Required the model to return an `inferred` map (`{ [lineId]: ["fieldName", ...] }`) listing any field it guessed or defaulted, so the UI can display an inferred badge and force review before calculating cost.
4. Set `response_format: { type: "json_object" }`, `temperature: 0`, and `max_tokens: 1500`.

`parseIntake()` validates the JSON with Zod and rejects missing fields, out-of-range shares, unknown model IDs, or provider/model mismatches, returning a clear reason so the UI falls back to the manual form.

## 4. How you used AI coding tools

I used an AI coding assistant during development to help scaffold parts of the Next.js routes, draft repetitive TypeScript interfaces and test cases, and help outline documentation structure. 

What I did not trust it with:
- **Pricing numbers and lever ordering**: every rate in `PRICING_SOURCES.md` and `lib/pricing/models.ts` was checked against official provider pricing pages, and the order in which levers are applied (downgrade → routing → caching → batch → committed) was deliberately chosen and locked down with 29 cost-engine tests including "lever savings add up exactly to total saving".
- **Customer interviews**: kept strictly manual from real conversations.

One time AI was wrong and I caught it: the assistant initially generated the intake `TaskType` Zod enum with values that didn't exist in `lib/engine/types.ts` (`classification_extraction`, `code_generation`, `rag_qa`). Typecheck/tests wouldn't catch a string mismatch until runtime integration; I caught it by reading `lib/engine/types.ts` and replaced the schema to import the engine types directly. A second time, the assistant suggested calling `makeReportId()` (which calls `Math.random()`) inside a client component `useState` initializer and inside `readSavedWorkspace()`. Next.js 16 Cache Components rejected that at build/prerender time (`Next.js encountered the unstable value Math.random() in a Client Component`). I caught it in the Vercel/CI build log and moved generation behind a `typeof window === "undefined"` guard and removed it from `readSavedWorkspace()`.

## 5. Self-rating (1 to 10)

- **Discipline: 7** — Started on Day 1, pushed commits across the build window, and kept a dated build log, though Day 4/5 work was compressed into longer sessions.
- **Code quality: 7** — Strong typing (`satisfies` tying intake enums to engine types), 40 passing tests, zero LLM involvement in deterministic cost math, clean separation of `lib/engine`, `lib/pricing`, and `lib/intake`; could improve by splitting the 28KB `app/page.tsx` into smaller components and moving in-memory rate limiting to Redis.
- **Design sense: 7** — Clear results dashboard with headline savings, before/after comparison bars, lever contribution breakdown, and per-workload cards; workspace form is thorough but dense.
- **Problem-solving: 8** — Isolating the Supabase `/rest/v1` double-path error, `sb_publishable_` vs `sb_secret_` key error, and Next.js 16 Cache Components `Math.random()` prerender error by reading build logs and surfacing real API error details rather than guessing.
- **Product thinking: 8** — Benchmark-gated recommendations refuse to invent savings when no model passes quality checks; public `/report/[id]` strips email/company and generates an OG image of the savings figure as a growth loop; GTM and unit economics are grounded in explicit assumptions rather than hand-waving.
