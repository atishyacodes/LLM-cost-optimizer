## Day 1 — 2026-12-21
**Hours worked:** 3
**Shipped today:** Next.js app, CI for lint, type-check and tests. Messaged people for interviews.
**Learned:** CI only runs workflows in .github/workflows at the repo root. node_modules must be ignored by Git.
**Stuck on:** Created the app in a subfolder and committed node_modules; fixed both in a follow-up commit.
**Tomorrow:** Pricing data, cost engine and tests, first interview.

## Day 2 — 2026-12-22

**Hours worked:** 2

**Shipped today:** Multi-provider pricing catalogue, LLM cost calculation engine, caching and batch optimisation logic, multi-workload dashboard, and benchmark-aware model quality validation. Deployed the updated application to Vercel with continuous integration enabled. Pushed the implementation to GitHub.

**Learned:** Cost optimisation cannot be separated from model quality. An unbenchmarked model should never be treated as a verified replacement. Also learned the importance of separating pricing assumptions from actual provider pricing and making optimisation calculations transparent.

## Day 3 — 2026-12-23

**Hours worked:** 2

**Shipped today:** Implemented persistent multi-workload management with browser local storage, allowing users to create, configure, edit and retain multiple workloads independently. Added the Results & Savings view with dynamic savings breakdowns. Implemented workload-specific advanced settings for caching, routing overrides and committed discounts. Refactored React state management to resolve CI lint failures. Successfully passed TypeScript, ESLint, all 34 automated tests and the Next.js production build. Manually verified workload persistence and settings across browser refreshes. Pushed the implementation and subsequent lint fix to GitHub.

**Learned:** React state should not be duplicated unnecessarily when it can be derived from the selected workload. Also learned how synchronous state updates inside effects can trigger React Hooks lint errors, and how to handle browser storage hydration without introducing those issues.

**Stuck on:** GitHub Actions flagged multiple `react-hooks/set-state-in-effect` violations in the workspace restoration and autosave logic, along with a missing dependency warning. Refactored the state architecture to derive advanced settings directly from the selected workload and removed unnecessary state-setting effects. Re-ran all local validation checks successfully.

**Tomorrow:** Start building the Build Logs feature, focusing on build history, structured execution logs, build stages, error reporting and execution metrics. Explore integration with GitHub Actions to retrieve actual CI build logs rather than simulated output.
**Stuck on:** Integrating quality validation initially introduced TypeScript interface mismatches and broke an existing high-savings regression test. Fixed the type definitions and updated the test to use explicit benchmark evidence without weakening the quality gate.

**Tomorrow:** Start designing real workload-specific benchmark datasets, evaluate candidate models, and begin populating the benchmark registry with actual quality measurements.

## Day 4 — 2026-12-25

**Hours worked:** 5

**Shipped today:** Built the plain-English LLM intake feature end to end: `/api/intake` route calling the model with JSON mode, Zod schema validation, unknown-model guard against the pricing registry, `inferred`-field flags, manual fallback on every failure path, per-IP rate limiting and a $5/day spend cap. Added 6 intake validation tests (bringing the suite to 40 tests). Built lead capture with Supabase storage (`leads` table, RLS + `service_role` grants, `lines` jsonb persistence), Resend transactional report email, public `/report/[id]` page with PII stripped, and dynamic Open Graph image. Fixed Next.js 16 Cache Components issues (`Math.random()` deferred to a client `useState`/`useEffect`, report route marked dynamic) so `next build` and Vercel deployments pass.

**Learned:** Next.js 16 Cache Components blocks `Math.random()` during prerender in client components unless deferred to a browser-only path, and dynamic routes reading `params` need explicit dynamic handling. On Supabase, `service_role` bypasses RLS but still needs explicit Postgres `GRANT INSERT/SELECT`, and `NEXT_PUBLIC_SUPABASE_URL` must be the bare Project URL without `/rest/v1` or the client double-appends the path.

**Stuck on:** Debugging the live Supabase insert path: first the `lines jsonb` column was missing, then `SUPABASE_SERVICE_ROLE_KEY` held the `sb_publishable_` key instead of `sb_secret_`, then `NEXT_PUBLIC_SUPABASE_URL` had `/rest/v1` appended. Added a URL-origin guard and surfaced real API error details in the form to isolate each failure.

**Tomorrow:** Finish README, ARCHITECTURE, TESTS, RETRO, DEVLOG, entrepreneurial docs, Lighthouse accessibility/performance fixes, screenshots and demo video.

## Day 5 — 2026-12-26

**Hours worked:** 5

**Shipped today:** Completed all required documentation (README with decisions and quick start, ARCHITECTURE with Mermaid diagram and data-flow, TESTS listing all 40 tests, RET****
