# Meterline pricing catalogue patch

This patch updates the existing cost engine's pricing catalogue, long-context calculations, and Google explicit-cache lifecycle model. It is intended to be extracted into the root of the existing Next.js repository.

## Files included

- `lib/pricing/types.ts`
- `lib/pricing/models.ts`
- `lib/engine/cost.ts`
- `lib/engine/calculate.ts`
- `lib/engine/types.ts`
- `lib/engine/validate.ts`
- `lib/engine/assumptions.ts`
- `lib/pricing/models.ts`
- `tests/cost-engine.test.ts`
- `PRICING_SOURCES.md`
- `PRICING_AUDIT.md`

## Apply it safely

1. Make sure your working tree is clean, or commit/stash your current work first.
2. Extract the archive into `C:\Users\atish\LLM-cost-optimizer`, allowing these exact files to be replaced.
3. Do **not** replace `package.json`, `package-lock.json`, `tsconfig.json`, or any Next.js app files.
4. Run:

```bash
npx tsc --noEmit
npm test
```

5. Review the diff before committing:

```bash
git status --short
git diff -- lib/pricing/types.ts lib/pricing/models.ts lib/engine/cost.ts lib/engine/calculate.ts tests/cost-engine.test.ts
```

6. If both checks pass, commit:

```bash
git add lib/pricing/types.ts lib/pricing/models.ts lib/engine/cost.ts lib/engine/calculate.ts tests/cost-engine.test.ts PRICING_SOURCES.md PRICING_AUDIT.md
git commit -m "fix: audit provider pricing and long-context costs"
git push
```

## Notes

- Internal model `id` values remain stable where possible; `apiModelId` stores the provider-facing identifier.
- Anthropic Opus and Sonnet internal IDs changed from `anthropic-opus-5-5` / `anthropic-sonnet-5-5` to `anthropic-opus-5-6` / `anthropic-sonnet-5-6`. If your app has persisted workload records using the old internal IDs, migrate those records or add a temporary alias before deploying.
- The current engine represents each workload line with one average prompt size. If prompt sizes span both sides of a provider's long-context threshold, split the workload into separate lines.
- Google cache storage duration remains a 730-hour/month assumption in the engine. Do not treat it as an exact bill until that assumption is configurable and calibrated to the workload's real cache lifecycle.
- The catalogue is a dated snapshot, not a live pricing API. Re-check official pages before production releases.
