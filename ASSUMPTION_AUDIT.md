# Meterline assumption audit

**Purpose:** distinguish provider list-price facts from workload estimates and Meterline commercial assumptions.

## Classification of inputs

| Input | Current default | Classification | Production recommendation |
|---|---:|---|---|
| `cacheHitRate` | 90% when omitted | Scenario assumption | Populate from provider usage telemetry. For Anthropic, compare `cache_read_input_tokens` with `cache_creation_input_tokens`; for other providers, use their corresponding cache usage fields. |
| `routableShare` | Task-level heuristic (80% classification, 50% chat/summarisation, 40% RAG, 20% code, 10% agentic) | Scenario assumption | Replace with the measured share that passes a task-specific quality evaluation. |
| `batchableShare` | Required workload input | User-provided operational estimate | Verify the exact model, endpoint, request format, latency tolerance and provider batch window. |
| `committedDiscount` | 0% | Commercial input; no default discount | Supply only a negotiated, contractually available value. It is not a provider list-price discount. |
| `prefixShare` | Required workload input | User-provided workload estimate | Derive from request/token telemetry, not a guess based only on prompt length. |
| `MAX_TIER` / model `tier` | Static provisional mapping | Product hypothesis | Benchmark candidate models against representative prompts and acceptance criteria. |
| Explicit cache object count and retention | Required when explicit Google-style cache mode is selected | User-provided lifecycle estimate | Derive from cache creation/deletion and usage telemetry. |

## Changes in this audit patch

1. Added per-workload `cacheHitRate`, `routableShare` and `committedDiscount` overrides.
2. Kept the existing 90% implicit-cache hit-rate and task routing shares as clearly disclosed scenario defaults for backwards compatibility. Result warnings identify when these defaults are used.
3. Changed the default committed-capacity discount from 20% to 0%. A non-zero discount must be explicitly supplied for a workload and is called out as a commercial assumption.
4. Added result warnings for batch eligibility, routing validation, cache-hit assumptions and provisional model quality tiers.
5. Explicit cache mode no longer silently falls back to implicit-cache economics on a model that has no explicit cache-storage price card. That model is priced without caching, and the result warns about the limitation.
6. Added tests for workload-specific overrides, zero default commitment, invalid overrides, assumption warnings and unsupported explicit-cache behavior.

## Important model limitations still open

- A single average input-token size cannot represent a distribution around long-context pricing thresholds. Split materially different prompt-size populations into separate workload lines or move to token-bucket distributions.
- The current routing estimate assumes that a percentage of requests can be served by a cheaper model. It does not include a classifier cost, fallback/retry rate, or quality-regression penalty. These must be measured before presenting the savings as production-realizable.
- `batchableShare` is user supplied, but the calculator does not yet have a provider endpoint capability matrix. Model-level batch price availability is not proof that every endpoint or request shape is batch eligible.
- The 90% cache-hit default is not a provider guarantee. Provider cache lifetimes and eligibility differ. Anthropic documents a 5-minute default minimum TTL that refreshes on use, with an optional 1-hour TTL; Google documents model-dependent implicit cache behavior and cache expiration/eviction. Use actual telemetry whenever possible.
- Explicit-cache lifecycle inputs currently describe one workload-level cache population. If routing splits a workload across models, cache object counts should eventually be modeled per target model to avoid applying one shared count ambiguously.
- Tier assignments and the task-to-tier matrix remain provisional until benchmarked.

## Sources checked

- Anthropic prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- OpenAI Batch API: https://developers.openai.com/api/docs/guides/batch
- OpenAI prompt caching: https://developers.openai.com/api/docs/guides/prompt-caching
- Google context caching: https://docs.cloud.google.com/gemini/platform/models/capabilities/context-caching
- Google batch inference: https://docs.cloud.google.com/gemini/platform/models/consumption-options/batch-inference
