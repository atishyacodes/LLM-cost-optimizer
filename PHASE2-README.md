# Meterline Phase 2 patch

## What this patch changes

1. Replaces the fixed 730-hour Google cache-storage assumption with explicit cache lifecycle inputs.
2. Separates Google explicit cache economics from probabilistic implicit caching:
   - explicit cache creation is billed once per cache object at standard input rates;
   - references are billed at cached-input rates;
   - storage is billed in million-token-hours;
   - batch traffic is not assumed to combine with explicit caching.
3. Keeps implicit caching on the existing 90% hit-rate assumption and does not add a storage fee to implicit cache usage.
4. Adds API-ID resolution helpers:
   - `getApiModelId(internalId)`
   - `getModelByApiId(provider, apiModelId)`
5. Adds tests for cache lifecycle pricing, retention sensitivity, validation, batch separation, and API-ID lookup.

## Applying the patch

Extract this ZIP into the root of:

`C:\Users\atish\LLM-cost-optimizer`

Allow the listed files to replace existing files. The ZIP contains only source, tests, and documentation; it does not contain `node_modules`, `.git`, `.next`, or build output.

Then run:

```bash
npx tsc --noEmit
npm test
```

## New workload fields

Existing workloads remain compatible. The default or omitted `cacheMode` is `"implicit"`.

For Google models with explicit cache-storage pricing, use:

```ts
cacheMode: "explicit",
explicitCache: {
  instancesPerMonth: 3,
  retentionHours: 6,
}
```

`instancesPerMonth` is the number of explicit cache objects created during the month. `retentionHours` is the average number of hours each object remains stored. These must come from workload telemetry or a stated estimate; they are not Google defaults.

When Meterline recommends a model without explicit cache-storage pricing, its available implicit caching behavior is used instead, and a warning is attached.

## API model IDs

Workload records continue to use Meterline's internal `modelId`. Provider adapters should resolve it before making a request:

```ts
const providerModelId = getApiModelId(workload.modelId);
```

The current repository has no provider request/dispatch implementation. This patch provides the resolver and tests but does not add provider API calls.

## Verification performed here

- Strict TypeScript compilation of the patched pricing and engine source passed.
- Manual Node assertions passed for:
  - explicit cache estimate of $29.043 for the included test workload;
  - storage cost increasing by $0.04 when retention doubles from 4 to 8 hours;
  - missing explicit-cache lifecycle input rejection;
  - provider API-ID resolution;
  - uniqueness of all 21 provider/API-ID pairs.
- The complete Vitest suite was not run in this environment. Run `npm test` in your repository after applying the patch.
