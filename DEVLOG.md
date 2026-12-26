# Dev Log

## 2026-12-21
- Set up Next.js 16 app with TypeScript, Tailwind, ESLint.
- Added CI workflow (lint, typecheck, test).
- Fixed app-in-subfolder and node_modules tracking issues; moved app to repo root.
- Sent interview requests to 10 people.

## 2026-12-22
- Built pricing registry for 6 providers (Anthropic, OpenAI, Google, Mistral, DeepSeek, Groq) with official source URLs and checked dates.
- Built deterministic cost engine: baseline cost, long-context rates, caching, batch, routing, committed discount, lever ordering, no double-counting.
- Added 34 tests including Groq batch+cache non-stacking and frontier quality gate.
- Wrote MODEL_TIERS.md and PRICING_SOURCES.md.

## 2026-12-23
- Added persistent multi-workload management with localStorage.
- Added Results & Savings view with charts and per-workload breakdown.
- Fixed React hooks lint errors (setState in effect) by deriving advanced settings from selected workload.
- Passed typecheck, lint, 34 tests, production build.

## 2026-12-25
- Built `/api/intake` with OpenAI JSON mode, Zod schema, registry cross-check, inferred flags, manual fallback, rate limit, $5/day cap.
- Added 6 intake validation tests → 40 total.
- Built Supabase lead capture, Resend report email, public `/report/[id]` with PII stripped, dynamic OG image.
- Debugged Vercel build: removed unsupported `runtime` config, deferred `Math.random()` to client initializer, marked report route dynamic.
- Debugged live Supabase insert: added `lines jsonb`, fixed `sb_secret_` key, normalized `NEXT_PUBLIC_SUPABASE_URL` origin.

## 2026-12-26
- Finalized docs: README, ARCHITECTURE, TESTS, RETRO, DEVLOG, GTM, UNIT_ECONOMICS, LANDING_COPY, METRICS.
- Cleaned up repo root and verified required filenames.
- Ran Lighthouse and fixed accessibility issues.
- Recorded screenshots and demo video.
