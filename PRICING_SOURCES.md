# Meterline pricing sources

**Last checked:** 2026-12-22  
**Currency:** USD per 1 million tokens unless stated otherwise.  
**Scope:** public first-party API pricing; provider-hosted platform pricing is not interchangeable unless stated.

> `checked` in `lib/pricing/models.ts` records when this audit opened the source. It is not a guarantee that prices remain unchanged. Re-check before each release and store an effective date when a provider announces a future change.

## Anthropic — Claude API

- Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Model IDs used: `claude-fable-5-2`, `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-haiku-5-5`.
- Standard rates (input/output): Fable 5.2 $8/$40; Opus 5.6 $4/$20; Sonnet 5.6 $2/$10; Haiku 5.5 $0.10/$0.50 up to 100,000 prompt tokens.
- Five-minute cache write rates: Fable $10, Opus $5, Sonnet $2.50, Haiku $0.125 per MTok up to 100k. Cache-read rates: Fable $0.20, Opus $0.20, Sonnet $0.10, Haiku $0.01.
- Batch input/output prices are 50% of standard. Cache modifiers stack with batch.
- Haiku 5.5 prompts above 100,000 tokens use input/output $0.50/$2.50, cache read $0.05, 5m write $0.625; batch input/output $0.25/$1.25.
- Claude 4.6 and later models (except Haiku 5.5) have full 1M context at standard rates. The model catalogue uses the 5-minute write option; 1-hour writes are not modeled.

## OpenAI API

- Pricing: https://developers.openai.com/api/docs/pricing
- Model IDs used: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
- Standard short-context input/output rates: Astra $8/$40; Sol $2/$10; Terra $1/$5; Luna $0.10/$0.50.
- Short-context cached-input rates: $0.40, $0.10, $0.05, and $0.01 respectively. The catalogue models 30-minute cache writes at $10, $2.50, $1.25, and $0.125 respectively.
- Batch input/output rates: Astra $4/$20; Sol $1/$5; Terra $0.50/$2.50; Luna $0.05/$0.25.
- Above 272,000 input tokens (including cached input), Long rates apply to all input and output tokens in that request. The catalogue now includes the corresponding Long standard and batch rates, as well as Long cached-input and 30-minute write rates.
- This catalogue models Standard speed and standard service tier only. Fast, Ultrafast, regional-processing, FedRAMP and other premiums are not included. OpenAI's 12-hour cache-write option is also not modeled.

## Google Gemini Developer API

- Pricing: https://ai.google.dev/gemini-api/docs/pricing (redirects to https://aistudio.google.com/docs/pricing)
- Context caching and cache lifecycle: https://docs.cloud.google.com/gemini/platform/models/capabilities/context-caching
- Model IDs used: `gemini-4-carbon`, `gemini-4-neon`, `gemini-helium`, `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`.
- Standard input/output rates: Carbon $4/$20; Neon $3/$15; Helium $1.50/$7.50; Gemini 3.5 Flash-Lite $0.30/$2.50; Gemini 2.5 Flash-Lite $0.10/$0.40.
- Current implicit cached-input rates in the catalogue: Carbon $0.20; Neon $0.15; Helium $0.075; 3.5 Flash-Lite $0.03; 2.5 Flash-Lite $0.01.
- Batch API advertises a 50% reduction; the model catalogue uses the provider's published batch rates where visible. Gemini 3.5 Flash-Lite batch input/output are $0.15/$1.25 and cached input $0.015. Gemini 2.5 Flash-Lite batch input/output are $0.05/$0.20 and cached input $0.01.
- Google states that beginning 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the service tier's base input rate; the current pre-effective-date catalogue notes this upcoming change.
- Explicit cache storage is $1 per million tokens per hour for the listed Flash-Lite cache SKUs. Google documents explicit cache storage as a separate charge based on cache lifetime; implicit caching has no separate storage charge. The engine therefore requires `instancesPerMonth` and average `retentionHours` for explicit-cache estimates instead of assuming a 730-hour month.
- Explicit cache creation is billed at standard input price; subsequent references use cached-input pricing. The current calculator does not assume explicit cache discounts stack with batch traffic. Google documents a default 60-minute cache TTL, configurable TTL, a one-minute minimum, and no maximum cache duration; the 60-minute default is not imposed as a workload assumption.

## Mistral API

- Pricing: https://docs.mistral.ai/inference/pricing
- Batch processing: https://docs.mistral.ai/inference/batch-processing
- Prompt caching: https://docs.mistral.ai/inference/conversations/advanced/prompt-caching
- API IDs used: `mistral-large-4-0`, `mistral-small-4-0-26-03`, `mistral-5-flash`, `mistral-5-nano`.
- Standard input/cached-input/output: Large 4 $0.70/$0.07/$2.10; Small 4 $0.15/no published cached rate/$0.60; 5 Flash $0.21/$0.025/$0.60; 5 Nano $0.105/$0.0125/$0.30.
- Batch processing is documented as 50% off. Batch rates in the catalogue are derived by halving input/output rates; they are not separate model-specific prices copied from the price table.
- The docs explain cached-token rates but do not clearly establish whether cached-input discounts stack with batch for every listed model. The catalogue conservatively does not stack them for Mistral batch traffic.

## DeepSeek API

- Pricing: https://api-docs.deepseek.com/quick_start/pricing/
- API IDs used: `deepseek-v4-pro`, `deepseek-flash` (currently served by DeepSeek V4.1 Flash-1214).
- Peak input/cache-hit/output: V4 Pro $1.32/$0.044/$3.96; Flash $0.30/$0.006/$1.20.
- Off-peak prices are half of peak. Peak hours: 01:00–04:00 and 06:00–10:00 UTC, Monday–Friday, excluding Chinese public holidays. All other periods are off-peak.
- The catalogue uses peak prices as a conservative default. It does not model the time-of-day distribution or a batch discount.

## Groq-hosted OpenAI GPT-OSS

- Models: https://console.groq.com/docs/models
- GPT-OSS 120B: https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT-OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b
- Batch API: https://console.groq.com/docs/batch
- Prompt caching: https://console.groq.com/docs/prompt-caching
- API IDs: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
- 120B input/cached-input/output: $0.33/$0.17/$0.71. 20B: $0.17/$0.09/$0.36.
- Batch is 50% off for both GPT-OSS models. The batch discount does not stack with prompt caching; all batch tokens use the batch rate regardless of cache status.

## Explicit exclusions and assumptions

- Prices are public list prices; no negotiated, volume, regional or reseller discounts are modeled.
- Quality tiers are provisional routing guardrails, not benchmark rankings.
- Meterline's 20% committed-capacity discount is hypothetical product pricing, not a discount offered by any provider.
- Cache hit rate, prefix reuse, cache storage duration, batchable traffic share and task routability are workload assumptions. They must be visible to users and adjustable.
