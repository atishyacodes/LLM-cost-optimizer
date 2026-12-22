# Meterline model tiers

**Status: provisional routing policy — not a benchmark ranking.**

Last reviewed: 2026-12-22  
Scope: the model catalogue currently represented in `lib/pricing/models.ts`.

## Why tiers exist

Meterline uses tiers to constrain automated model substitution. A tier is a coarse routing guardrail, not a claim that every model in a tier is equivalent or that a model in a higher tier wins every task.

- **Tier 1 — Frontier:** reserve for the most demanding reasoning, coding, agentic, or quality-sensitive requests.
- **Tier 2 — Strong general-purpose:** candidate for normal production workloads where a small quality trade-off may be acceptable after evaluation.
- **Tier 3 — Efficient:** candidate for narrow, repetitive, high-volume, or latency/cost-sensitive tasks. Validate against the actual workload before routing production traffic.

The tiers are deliberately broad. Provider marketing descriptions help identify intended use, but do not establish comparative quality across providers. No cross-provider benchmark dataset or Meterline-owned evaluation was supplied for this version. Therefore every placement below remains **provisional** until evaluated on representative prompts.

## Current catalogue placements

| Provider | Model ID in Meterline | Provider API ID | Tier | Provisional rationale / caveat |
|---|---|---:|---|
| Anthropic | `anthropic-fable-5-2` | `claude-fable-5-2` | 1 | Positioned as demanding reasoning and long-horizon agentic work. |
| Anthropic | `anthropic-opus-5-6` | `claude-opus-5-6` | 1 | Positioned for long-running agentic coding and knowledge work. |
| Anthropic | `anthropic-sonnet-5-6` | `claude-sonnet-5-6` | 2 | Strong coding/general-purpose option; retain a quality gate for harder work. |
| Anthropic | `anthropic-haiku-5-5` | `claude-haiku-5-5` | 3 | Fast, cost-efficient option; evaluate on narrow tasks before routing. |
| OpenAI | `openai-gpt-6-3-astra` | `gpt-6.3-astra` | 1 | Intended flagship placement; Model ID and standard pricing have been reconciled to the API catalogue; Long-context and non-standard service modes are separately documented. |
| OpenAI | `openai-gpt-6-2-sol` | `gpt-6.2-sol` | 2 | Intended general-purpose placement; Model ID and standard pricing have been reconciled; Long-context and non-standard service modes are separately documented. |
| OpenAI | `openai-gpt-6-1-terra` | `gpt-6.1-terra` | 2 | Intended general-purpose placement; Model ID and standard pricing have been reconciled; Long-context and non-standard service modes are separately documented. |
| OpenAI | `openai-gpt-6-luna` | `gpt-6-luna` | 3 | Intended lightweight placement; Model ID and standard pricing have been reconciled; Long-context and non-standard service modes are separately documented. |
| Google | `google-gemini-4-carbon` | `gemini-4-carbon` | 1 | Intended flagship placement; provider API ID is now recorded; availability and prices are specific to the Gemini Developer API, not Vertex AI. |
| Google | `google-gemini-4-neon` | `gemini-4-neon` | 2 | Intended middle-tier placement; provider API ID is now recorded for the Gemini Developer API. |
| Google | `google-gemini-helium` | `gemini-helium` | 2 | Intended middle-tier placement; provider API ID is now recorded for the Gemini Developer API. |
| Google | `google-gemini-3-5-flash-lite` | `gemini-3.5-flash-lite` | 3 | Efficient model family; suitable candidate for high-volume narrow tasks after evaluation. |
| Google | `google-gemini-2-5-flash-lite` | `gemini-2.5-flash-lite` | 3 | Efficient/legacy candidate; verify current availability before recommending; this entry is an older generation. |
| Mistral | `mistral-large-4` | `mistral-large-4-0` | 2 | Generalist open-weight model with reasoning, coding, tool use and agentic positioning; tier is a conservative routing policy, not a benchmark conclusion. |
| Mistral | `mistral-small-4` | `mistral-small-4-0-26-03` | 3 | Lower-cost generalist; evaluate quality on the target task. |
| Mistral | `mistral-5-flash` | `mistral-5-flash` | 3 | Cost-sensitive model, but release notes describe agentic and coding workloads; test before making it a default for those tasks. |
| Mistral | `mistral-5-nano` | `mistral-5-nano` | 3 | Explicitly positioned for high-volume, latency- and cost-sensitive reasoning/agentic workloads. |
| DeepSeek | `deepseek-v4-pro` | `deepseek-v4-pro` | 2 | Strong general/reasoning candidate; exact benchmark position is not established here. |
| DeepSeek | `deepseek-flash` | `deepseek-flash` | 3 | Lower-cost Flash option; confirm quality for the specific task. |
| Groq | `groq-gpt-oss-120b` | `openai/gpt-oss-120b` | 2 | Higher-capacity open-weight option with tool use and reasoning; provider-hosted performance is not a direct quality tier. |
| Groq | `groq-gpt-oss-20b` | `openai/gpt-oss-20b` | 3 | Compact, cost-efficient open-weight option; validate task quality. |

## Task-level quality guardrails

These are the current `MAX_TIER` assumptions from `lib/engine/assumptions.ts`. They define the lowest quality tier the engine is allowed to consider for a given task and user requirement.

| Task | `frontier` requirement | `good_enough` requirement | `cheapest` requirement |
|---|---:|---:|---:|
| Chat | Tier 1 only | Up to Tier 2 | Up to Tier 3 |
| Classification | Tier 1 only | Up to Tier 3 | Up to Tier 3 |
| Summarisation | Tier 1 only | Up to Tier 2 | Up to Tier 3 |
| Code | Tier 1 only | Up to Tier 2 | Up to Tier 2 |
| RAG | Tier 1 only | Up to Tier 2 | Up to Tier 3 |
| Agentic | Tier 1 only | Tier 1 only | Up to Tier 2 |

The phrase “up to Tier N” means tiers 1 through N are eligible. The engine must not infer that a model is safe for a task just because it is cheap or because a provider labels it “fast”.

## Routing policy and safeguards

1. **Evaluate before enabling automatic routing.** Build a representative prompt set for each task and compare candidate outputs against the incumbent model.
2. **Measure task quality, not only generic benchmark scores.** Use task-specific metrics: exact match/F1 for classification, rubric scoring and factuality for summaries, test pass rate for code, retrieval-grounded answer accuracy for RAG, and end-to-end success/tool correctness for agentic workflows.
3. **Set acceptance thresholds before testing.** Record quality delta, failure rate, latency, token usage and cost. Do not select thresholds after seeing which model wins.
4. **Keep a fallback.** Route uncertain, high-impact or low-confidence requests to the incumbent/highest approved tier.
5. **Canary changes.** Start with a small traffic share, log model/version and outcome, and provide a fast rollback.
6. **Re-test after model or provider changes.** Model aliases, snapshots, quantization, serving infrastructure and provider-side updates can change behavior.
7. **Do not treat tiers as permanent.** Store tier assignments in data/config and review them when new models or benchmark evidence appears.

## What would make these tiers evidence-backed?

For every model, add:

- Exact provider model ID/snapshot and API platform.
- A dated source for intended capabilities and availability.
- Meterline evaluation dataset/version and task-specific scores.
- Baseline model, acceptance threshold and quality delta.
- Latency and cost measured under the same workload.
- Evaluation date, sample size and known limitations.

Until those fields exist, display tier labels as **provisional** in the product and avoid language such as “equivalent quality” or “same performance”.

## Primary sources consulted

- Anthropic model descriptions and API pricing: <https://claude.com/pricing> and <https://platform.claude.com/docs/en/about-claude/pricing>
- OpenAI API pricing/model catalogue: <https://developers.openai.com/api/docs/pricing>
- Google Cloud Model Garden pricing: <https://cloud.google.com/model-garden/pricing>
- Mistral model pricing: <https://docs.mistral.ai/inference/pricing>
- Mistral Large 4 model card: <https://docs.mistral.ai/models/mistral-large-4-0>
- Mistral 5 Flash/Nano release notes: <https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview>
- DeepSeek model/pricing documentation: <https://api-docs.deepseek.com/quick_start/pricing>
- Groq-hosted GPT-OSS 120B model page: <https://console.groq.com/docs/model/openai/gpt-oss-120b>
- Groq-hosted GPT-OSS 20B model page: <https://console.groq.com/docs/model/openai/gpt-oss-20b>
