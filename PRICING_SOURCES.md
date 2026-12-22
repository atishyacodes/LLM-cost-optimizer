# Pricing sources

All prices are in USD per 1M tokens, Standard tier, global routing. "Batch" means the provider's 50%-off asynchronous API.

## Anthropic

Source: https://platform.claude.com/docs/en/about-claude/pricing (checked 2026-12-21)

- Claude Fable 5.2: input $8 / output $40
  - Prompt caching: 5-minute write $10 / read $0.20
  - Batch: input $4 / output $20
- Claude Opus 5.5: input $4 / output $20
  - Prompt caching: 5-minute write $5 / read $0.20
  - Batch: input $2 / output $10
- Claude Sonnet 5.5: input $2 / output $10
  - Prompt caching: 5-minute write $2.50 / read $0.10
  - Batch: input $1 / output $5
- Claude Haiku 5.5, prompts up to 100,000 tokens: input $0.10 / output $0.50
  - Prompt caching: 5-minute write $0.125 / read $0.01
  - Batch: input $0.05 / output $0.25
- Claude Haiku 5.5, prompts over 100,000 tokens: input $0.50 / output $2.50
  - Prompt caching: 5-minute write $0.625 / read $0.05
  - Batch: input $0.25 / output $1.25

## OpenAI

Source: https://developers.openai.com/api/docs/pricing (checked 2026-12-21)

Short-context rates apply to requests up to 272,000 input tokens. Above that, the long-context rates apply to the whole request.

- gpt-6.3-astra: input $8 / output $40
  - Prompt caching: 30-minute write $10 / read $0.40
  - Batch: input $4 / output $20, cached input $0.20
  - Long context: input $16 / output $60 / cached input $0.80
- gpt-6.2-sol: input $2 / output $10
  - Prompt caching: 30-minute write $2.50 / read $0.10
  - Batch: input $1 / output $5, cached input $0.05
  - Long context: input $4 / output $15 / cached input $0.20
- gpt-6.1-terra: input $1 / output $5
  - Prompt caching: 30-minute write $1.25 / read $0.05
  - Batch: input $0.50 / output $2.50, cached input $0.025
  - Long context: input $2 / output $7.50 / cached input $0.10
- gpt-6-luna: input $0.10 / output $0.50
  - Prompt caching: 30-minute write $0.125 / read $0.01
  - Batch: input $0.05 / output $0.25, cached input $0.005
  - Long context: input $0.20 / output $0.75 / cached input $0.02

## Google (Gemini API)

Source: https://ai.google.dev/gemini-api/docs/pricing (checked 2026-12-22)

Gemini 4 models support implicit caching only. From 2027-01-12, cache writes on Gemini 4 models cost 1.25x the base input rate.

- Gemini 4 Carbon (gemini-4-carbon): input $4 / output $20
  - Context caching: read $0.20 (implicit only)
  - Batch: input $2 / output $10, cache read $0.10
- Gemini 4 Neon (gemini-4-neon): input $3 / output $15
  - Context caching: read $0.15 (implicit only)
  - Batch: input $1.50 / output $7.50, cache read $0.075
- Gemini Helium (gemini-helium): input $1.50 / output $7.50
  - Context caching: read $0.075 (implicit only)
  - Batch: input $0.75 / output $3.75, cache read $0.0375
- Gemini 3.5 Flash-Lite (gemini-3.5-flash-lite): input $0.30 / output $2.50
  - Context caching: read $0.03, storage $1.00 per 1M tokens per hour
  - Batch: input $0.15 / output $1.25, cache read $0.015
- Gemini 2.5 Flash-Lite (gemini-2.5-flash-lite): input $0.10 / output $0.40
  - Context caching: read $0.01, storage $1.00 per 1M tokens per hour
  - Batch: input $0.05 / output $0.20, cache read $0.01

## Mistral

Source: https://docs.mistral.ai/inference/pricing (checked 2026-12-21). Batch discount: https://mistral.ai/pricing/ (checked 2026-12-22).

Batch is 50% off the standard rates. "-" for cached input means the pricing page lists no cache rate for that model. Regional inference adds 10%; the rates below are global.

- Mistral Large 4: input $0.70 / output $2.10
  - Cached input: $0.07
  - Batch: input $0.35 / output $1.05
- Mistral Small 4: input $0.15 / output $0.60
  - Cached input: not listed
  - Batch: input $0.075 / output $0.30
- Mistral 5 Flash: input $0.21 / output $0.60
  - Cached input: $0.025
  - Batch: input $0.105 / output $0.30
- Mistral 5 Nano: input $0.105 / output $0.30
  - Cached input: $0.0125
  - Batch: input $0.0525 / output $0.15

## DeepSeek

Source: https://api-docs.deepseek.com/quick_start/pricing (checked 2026-12-22)

DeepSeek has two API models and charges double during peak hours (01:00-04:00 and 06:00-10:00 UTC, Monday to Friday, excluding Chinese public holidays). It lists no batch discount. Prices below are peak / off-peak.

- deepseek-v4-pro: input (cache miss) $1.32 / $0.66, output $3.96 / $1.98
  - Cache hit: $0.044 / $0.022
- deepseek-flash: input (cache miss) $0.30 / $0.15, output $1.20 / $0.60
  - Cache hit: $0.006 / $0.003

## Open-weight models on Groq

Sources (checked 2026-12-21 for prices, 2026-12-22 for discounts):
- Prices: https://console.groq.com/docs/models
- Batch: https://console.groq.com/docs/batch
- Prompt caching: https://console.groq.com/docs/prompt-caching

Groq raised its gpt-oss prices on 2026-12-01, so older articles show lower prices. Llama 3.1 8B and Llama 3.3 70B are listed as "Contact Sales" with no public price, so they are not in the engine.

- gpt-oss-120b (openai/gpt-oss-120b): input $0.33 / output $0.71
  - Prompt caching: cached input is 50% off the input rate ($0.165), no write fee
  - Batch: 50% off all tokens
- gpt-oss-20b (openai/gpt-oss-20b): input $0.17 / output $0.36
  - Prompt caching: cached input is 50% off the input rate ($0.085), no write fee
  - Batch: 50% off all tokens

On Groq, the batch discount does not stack with the prompt caching discount. Batch tokens are billed at the 50% batch rate whether or not they hit the cache.