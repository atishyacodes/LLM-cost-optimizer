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

**Stuck on:** Integrating quality validation initially introduced TypeScript interface mismatches and broke an existing high-savings regression test. Fixed the type definitions and updated the test to use explicit benchmark evidence without weakening the quality gate.

**Tomorrow:** Start designing real workload-specific benchmark datasets, evaluate candidate models, and begin populating the benchmark registry with actual quality measurements.
