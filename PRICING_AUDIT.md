# Meterline pricing catalogue audit

**Audit date:** 2026-12-22  
**Scope:** `lib/pricing/models.ts` as captured in the project hand-off transcript, checked against provider documentation available on the audit date.

## Executive summary

The cost-engine tests passing confirms internal arithmetic and invariants; it does **not** establish that the model IDs, list prices, cache prices, batch prices or model availability are correct. Do not present the current estimates as production-grade until the issues below are resolved.

| Provider | Audit status | Main finding |
|---|---|---|
| Anthropic | Partially aligned | Main 5-minute cache prices match the public pricing page, but long-context pricing is only warned about, not calculated. Batch/cache behavior and TTL assumptions need explicit validation. |
| OpenAI | Needs correction | The model IDs and several rates in the code do not line up cleanly with the current official pricing page. Rebuild this section from exact API model IDs and the selected pricing mode/context tier. |
| Google | Needs correction/verification | Some Gemini 4 names and IDs in the code are not clearly matched to the official API catalogue. Verify exact platform/SKU, cache behavior, batch rate and date-effective pricing. |
| Mistral | Partially aligned | Standard prices for Large 4, Small 4, 5 Flash and 5 Nano are supported by official documentation. Batch rates were halved arithmetically; do not treat them as verified until the provider's batch price is confirmed. |
| DeepSeek | Mostly aligned | The code's peak cache-hit, cache-miss and output rates match the official table for V4 Pro and V4.1 Flash. Peak/off-peak schedule needs to be modeled or clearly stated. |
| Groq | Needs correction | Standard prices match the model pages, but the cached-input values in code are lower than the displayed official prices. The batch discount and cache/batch stacking rule need a primary source. |

## Findings by provider

### Anthropic

- The public pricing page lists Fable 5.2 at $8 input / $40 output per MTok, Opus 5.5 at $4 / $20, Sonnet 5.5 at $2 / $10, and Haiku 5.5 at $0.10 / $0.50 for prompts up to 100K. The current code's standard input/output rates for these four entries align with those figures.
- The 5-minute cache read/write rates in the code align with the public pricing page for these models.
- **Important calculation gap:** Haiku 5.5 prompts above 100K are priced at higher rates. The current engine only emits a warning and still computes using standard rates. This underestimates cost for affected requests. Either implement threshold-aware pricing or block/mark those estimates as incomplete.
- The code models one cache-write price. Anthropic also distinguishes 5-minute and 1-hour writes. If Meterline only models 5-minute writes, label that assumption in the UI and data schema.
- The rate card also lists batch pricing and cache pricing by batch tier. Verify that the exact batch/cache combination in the code matches the chosen API scope and TTL.

### OpenAI

- The current code uses IDs such as `openai-gpt-6-3-astra`, `openai-gpt-6-2-sol`, `openai-gpt-6-1-terra` and `openai-gpt-6-luna`.
- The official pricing page surfaced during this audit uses names such as `gpt-6-astra`, `gpt-6.1-sol`, `gpt-6.1-terra` and `gpt-6-luna`. The code's Astra ID in particular does not match the listed API model ID. Treat all OpenAI IDs as unverified until copied exactly from the official API catalogue.
- The official page exposes multiple price contexts/modes (including flagship/all-model and standard/batch/faster modes, plus context-length differences). The code's fixed rates ($8/$40 for Astra, $2/$10 for Sol, $1/$5 for Terra, $0.10/$0.50 for Luna) cannot be assumed to represent the default API price without reconciling the exact row and mode.
- The code's 272K long-context threshold is a warning-only implementation. If the provider charges the higher rate on the entire request above the threshold, the engine must calculate that rate rather than merely warn.

### Google

- The official Google Cloud Model Garden pricing page lists Gemini 4 Carbon, Gemini 4 Argon and Gemini 4 Hydrogen, and lists Gemini 3.5 Flash-Lite at $0.30 input / $2.50 output per MTok with cached input at $0.03 in the displayed global pricing tier.
- The code includes `google-gemini-4-neon` and `google-gemini-helium`. Do not assume those are valid Google API model IDs or interchangeable across Google AI Studio and Vertex AI. Verify each against the exact API surface the app will call.
- The code has a `google-gemini-2-5-flash-lite` entry with batch input $0.05 and output $0.20, while cached input is also $0.01. Verify whether that batch cached-input rate is correct; the current data is not enough to establish it.
- The code's note about future cache-write pricing should be tied to the official source and effective date. The engine's current cache calculation does not model explicit cache storage/write billing for every Google SKU consistently; inspect `cost.ts` before relying on those estimates.
- Google pricing can vary by platform, region, context length and batch/flex tier. Record those dimensions rather than collapsing them into a single universal price where they differ.

### Mistral

- Official pricing supports Mistral Large 4 at $0.70 input / $2.10 output with cached input $0.07; Small 4 at $0.15 / $0.60 with cached input $0.015; Mistral 5 Flash at $0.21 / $0.60 with cached input $0.025; and Mistral 5 Nano at $0.105 / $0.30 with cached input $0.0125.
- The standard rates in the code align with these displayed values.
- The code comment explicitly says batch prices were derived by halving standard prices. That is arithmetic based on a claimed 50% discount, not a model-specific price read from the pricing table. Keep `batch` disabled until the provider's current batch rate and eligibility are verified for each model.
- The code comment says cache/batch stacking is unverified. The current representation effectively avoids applying cached rates to the batch rate. Keep that conservative behavior until an official rule is confirmed; document it as a limitation, not a provider guarantee.

### DeepSeek

- The official pricing page identifies the API model names `deepseek-v4-pro` and `deepseek-flash` (the latter currently maps to DeepSeek V4.1 Flash-1017).
- The code's peak rates align with the official table: V4 Pro cache hit $0.044, cache miss $1.32, output $3.96; Flash cache hit $0.006, cache miss $0.30, output $1.20 per MTok.
- The official page states off-peak rates are half of peak rates and defines peak windows in UTC. The code uses peak pricing as a conservative default, which is acceptable if the UI clearly says so. A more accurate calculator should use the workload's time distribution or show peak/off-peak scenarios.
- No batch discount is listed in the official pricing table reviewed; leaving batch unavailable is the safe default.

### Groq

- Official Groq model pages show GPT-OSS 120B at $0.33 input / $0.71 output / $0.17 cached input per MTok, and GPT-OSS 20B at $0.17 / $0.36 / $0.09.
- The code uses cache reads of $0.165 and $0.085. Those are simple half-price calculations and do not match the displayed official cached-input prices ($0.17 and $0.09). Update them to the official values.
- The code includes batch prices at exactly half of standard prices and a rule that batch does not stack with caching. The model pages reviewed do not establish those batch terms. Do not present them as verified. Find the official Groq batch documentation and confirm per-model eligibility and whether the cached-input rate can be combined with batch. Until then, remove/disable Groq batch pricing or mark it as an explicitly unverified scenario.
- Keep exact API IDs (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`) alongside Meterline's internal IDs so requests and pricing records cannot drift.

## Required changes before production estimates

1. **Add provider model IDs separately from internal IDs.** Store the exact API identifier and platform (for example, Groq vs OpenAI-hosted) for each entry.
2. **Make pricing dimensions explicit.** At minimum: region, context band, service tier, batch eligibility, cache TTL/write mode, and effective date.
3. **Fix OpenAI IDs and re-enter its prices** from the exact official pricing row selected for the app's API mode.
4. **Correct Groq cached-input rates** to $0.17 and $0.09 per MTok, and remove unsupported batch assumptions until sourced.
5. **Verify Google model names and SKUs** against the exact Google API product used by Meterline.
6. **Verify Mistral batch rates** per model; do not use a blanket derived 50% rate without evidence.
7. **Implement threshold-aware pricing** for Anthropic Haiku and OpenAI long-context pricing. A warning without a corrected calculation is not an estimate.
8. **Model cache costs accurately.** Distinguish cached input reads, cache writes, TTL, explicit storage fees and cache-hit assumptions. The current single `cacheWrite`/`cacheRead` shape is not sufficient for all provider rules.
9. **Add effective dates and automated freshness checks.** `checked` should mean a human opened the cited source on that date, not merely the date the row was copied into the code.
10. **Keep hypothetical Meterline commercial discounts separate from provider list pricing.** The 20% committed-capacity discount is a Meterline assumption/offer, not a provider discount; do not imply it is contractually available unless confirmed.

## Primary sources

- Anthropic pricing: <https://claude.com/pricing>
- Anthropic detailed pricing: <https://platform.claude.com/docs/en/about-claude/pricing>
- Anthropic dated rate card: <https://assets.claude.com/b53f28c41b080e9544977cc2e67c482f1a137781.pdf>
- OpenAI API pricing: <https://developers.openai.com/api/docs/pricing>
- Google Cloud Model Garden pricing: <https://cloud.google.com/model-garden/pricing>
- Mistral API pricing: <https://docs.mistral.ai/inference/pricing>
- Mistral Large 4 model page: <https://docs.mistral.ai/models/mistral-large-4-0>
- Mistral 5 Flash/Nano release notes: <https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview>
- DeepSeek pricing: <https://api-docs.deepseek.com/quick_start/pricing>
- Groq GPT-OSS 120B: <https://console.groq.com/docs/model/openai/gpt-oss-120b>
- Groq GPT-OSS 20B: <https://console.groq.com/docs/model/openai/gpt-oss-20b>
