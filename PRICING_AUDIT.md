# Meterline pricing catalogue — audit and patch notes

**Audit date:** 2026-12-22  
**Source of truth:** linked official provider API documentation in `PRICING_SOURCES.md`.

## What changed in this patch

1. Added `apiModelId` separately from Meterline's stable internal `id` so internal workload references cannot be confused with provider API identifiers.
2. Replaced the older Anthropic Opus/Sonnet entries with the currently listed Opus 5.6 and Sonnet 5.6 models. Kept Fable 5.2 and Haiku 5.5.
3. Added actual long-context rate cards for OpenAI models above 272,000 input tokens and Claude Haiku 5.5 above 100,000 prompt tokens. The cost engine now applies those rates to the whole request, rather than warning while underpricing it.
4. Corrected Groq cached-input prices to $0.17 for GPT-OSS 120B and $0.09 for GPT-OSS 20B. Kept the documented non-stacking batch/cache behavior.
5. Added exact API model identifiers for Google, DeepSeek, Mistral and Groq.
6. Updated DeepSeek Flash's display name to DeepSeek V4.1 Flash, while retaining the documented API alias `deepseek-flash`.
7. Set the source-check date to 2026-12-22 for catalogue rows checked in this audit.

## Provider-by-provider result

| Provider | Result | Remaining caveat |
|---|---|---|
| Anthropic | Current Fable 5.2, Opus 5.6, Sonnet 5.6 and Haiku 5.5 rates; batch/cache modifiers and Haiku long-context card represented. | Only 5-minute cache writes modeled; 1-hour writes and US-only inference premium are excluded. |
| OpenAI | Standard, batch, cached input, 30-minute writes and Long context rates represented for four model IDs. | Fast/Ultrafast modes, 12-hour cache writes, regional processing and other premiums excluded. |
| Google | Carbon, Neon, Helium, Gemini 3.5 Flash-Lite and 2.5 Flash-Lite IDs/rates represented. | Gemini 4 cache-write change is future-dated 2027-01-12. Storage duration is an engine assumption. |
| Mistral | Standard rates verified; batch rate calculated from documented 50% discount. | Cache + batch stacking is not assumed because the public docs reviewed do not clearly specify the combination. |
| DeepSeek | Current API aliases and peak/off-peak prices verified. | Peak rates are used as the default; no time-of-day mix or batch pricing modeled. |
| Groq | Exact GPT-OSS API IDs, cached rates and batch rules verified. | Batch/caching discounts do not stack; batch path deliberately uses batch rates only. |

## Important interpretation details

- `checked` means the official source was reviewed on the audit date, not that the provider promises the rate will remain valid.
- OpenAI and Anthropic have multiple cache-write TTLs. This implementation uses a single cache-write price for one documented mode: OpenAI 30-minute writes and Anthropic 5-minute writes.
- The current workload shape has one average `inputTokens` value per line. Threshold-aware pricing therefore treats the whole line as above or below the provider threshold based on that average. If a line mixes prompt lengths around a threshold, split it into separate workload lines for an accurate estimate.
- Google explicit cache storage is now modeled from workload-supplied cache-object count and average retention hours. It is not inferred from request count. Implicit caching remains a separate path with no storage charge and the 90% hit-rate assumption.
- Explicit cache creation is billed once per cache object at standard input rates; references are billed at the cached-input rate; storage is billed in MTok-hours. Batch traffic is not assumed to combine with explicit caching. These lifecycle inputs must be calibrated from telemetry for production estimates.
- Cache hit rate (currently 90%), routable shares, quality tier placements and Meterline's 20% committed discount remain assumptions. The committed discount is not a provider discount.

## Verification performed for this patch

- TypeScript strict compile passed for all patched `lib/` files.
- Manual executable checks passed for 21 unique model records, unique provider/API-ID pairs, Anthropic Haiku long-context pricing, OpenAI long-context pricing, and Groq cached-input pricing.
- The full Vitest suite should be run in the target repository after applying this follow-up patch. Added coverage checks explicit cache write/read/storage economics, retention-duration sensitivity, missing lifecycle inputs, batch separation, and API-ID resolution.

## Follow-up assumption audit

See `ASSUMPTION_AUDIT.md` for the distinction between measured workload data, scenario defaults and commercial assumptions. The follow-up engine patch adds per-line cache-hit, routing-share and committed-discount overrides; removes the default 20% committed discount; and warns when routing, caching or batch savings depend on unverified assumptions. The 90% cache-hit rate and task routing shares remain disclosed scenario defaults for backwards compatibility, not measured values.
