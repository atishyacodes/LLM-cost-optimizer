import type { ModelPrice } from "./types";

const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const GOOGLE_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_URL = "https://console.groq.com/docs/models";
const CHECKED = "2026-12-22";

/**
 * USD per 1M tokens. `id` is Meterline's stable key; `apiModelId` is the
 * provider-facing model identifier. Prices are standard/global API rates.
 *
 * Batch/caching policy is deliberately conservative where stacking is not
 * explicitly documented. Quality tiers remain provisional.
 */
export const MODELS: readonly ModelPrice[] = [
  // Anthropic — first-party Claude API, global routing.
  {
    id: "anthropic-fable-5-2",
    apiModelId: "claude-fable-5-2",
    provider: "anthropic",
    name: "Claude Fable 5.2",
    tier: 1,
    standard: { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
    batch: { input: 4, output: 20, cacheRead: 0.1, cacheWrite: 5 },
    sourceUrl: ANTHROPIC_URL,
    checked: CHECKED,
  },
  {
    id: "anthropic-opus-5-6",
    apiModelId: "claude-opus-5-6",
    provider: "anthropic",
    name: "Claude Opus 5.6",
    tier: 1,
    standard: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
    batch: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    sourceUrl: ANTHROPIC_URL,
    checked: CHECKED,
  },
  {
    id: "anthropic-sonnet-5-6",
    apiModelId: "claude-sonnet-5-6",
    provider: "anthropic",
    name: "Claude Sonnet 5.6",
    tier: 2,
    standard: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25 },
    sourceUrl: ANTHROPIC_URL,
    checked: CHECKED,
  },
  {
    id: "anthropic-haiku-5-5",
    apiModelId: "claude-haiku-5-5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    tier: 3,
    standard: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625 },
    longContext: {
      thresholdTokens: 100_000,
      standard: { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite: 0.625 },
      batch: { input: 0.25, output: 1.25, cacheRead: 0.025, cacheWrite: 0.3125 },
    },
    sourceUrl: ANTHROPIC_URL,
    checked: CHECKED,
  },

  // OpenAI — Standard speed, standard service tier, global rates.
  {
    id: "openai-gpt-6-3-astra",
    apiModelId: "gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    tier: 1,
    standard: { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10 },
    batch: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
    longContext: {
      thresholdTokens: 272_000,
      standard: { input: 16, output: 60, cacheRead: 0.8, cacheWrite: 20 },
      batch: { input: 8, output: 30, cacheRead: 0.4, cacheWrite: 10 },
    },
    sourceUrl: OPENAI_URL,
    checked: CHECKED,
  },
  {
    id: "openai-gpt-6-2-sol",
    apiModelId: "gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    tier: 2,
    standard: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    batch: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25 },
    longContext: {
      thresholdTokens: 272_000,
      standard: { input: 4, output: 15, cacheRead: 0.2, cacheWrite: 5 },
      batch: { input: 2, output: 7.5, cacheRead: 0.1, cacheWrite: 2.5 },
    },
    sourceUrl: OPENAI_URL,
    checked: CHECKED,
  },
  {
    id: "openai-gpt-6-1-terra",
    apiModelId: "gpt-6.1-terra",
    provider: "openai",
    name: "GPT-6.1 Terra",
    tier: 2,
    standard: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25 },
    batch: { input: 0.5, output: 2.5, cacheRead: 0.025, cacheWrite: 0.625 },
    longContext: {
      thresholdTokens: 272_000,
      standard: { input: 2, output: 7.5, cacheRead: 0.1, cacheWrite: 2.5 },
      batch: { input: 1, output: 3.75, cacheRead: 0.05, cacheWrite: 1.25 },
    },
    sourceUrl: OPENAI_URL,
    checked: CHECKED,
  },
  {
    id: "openai-gpt-6-luna",
    apiModelId: "gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    tier: 3,
    standard: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
    batch: { input: 0.05, output: 0.25, cacheRead: 0.005, cacheWrite: 0.0625 },
    longContext: {
      thresholdTokens: 272_000,
      standard: { input: 0.2, output: 0.75, cacheRead: 0.02, cacheWrite: 0.25 },
      batch: { input: 0.1, output: 0.375, cacheRead: 0.01, cacheWrite: 0.125 },
    },
    sourceUrl: OPENAI_URL,
    checked: CHECKED,
  },

  // Google Gemini Developer API, paid tier, USD. Gemini 4 write charge starts 2027-01-12.
  {
    id: "google-gemini-4-carbon",
    apiModelId: "gemini-4-carbon",
    provider: "google",
    name: "Gemini 4 Carbon",
    tier: 1,
    standard: { input: 4, output: 20, cacheRead: 0.2 },
    batch: { input: 2, output: 10, cacheRead: 0.1 },
    priceNote: "Implicit caching only. From 2027-01-12, cache writes cost 1.25x base input; current estimate assumes pre-change pricing.",
    sourceUrl: GOOGLE_URL,
    checked: CHECKED,
  },
  {
    id: "google-gemini-4-neon",
    apiModelId: "gemini-4-neon",
    provider: "google",
    name: "Gemini 4 Neon",
    tier: 2,
    standard: { input: 3, output: 15, cacheRead: 0.15 },
    batch: { input: 1.5, output: 7.5, cacheRead: 0.075 },
    priceNote: "Implicit caching only. From 2027-01-12, cache writes cost 1.25x base input; current estimate assumes pre-change pricing.",
    sourceUrl: GOOGLE_URL,
    checked: CHECKED,
  },
  {
    id: "google-gemini-helium",
    apiModelId: "gemini-helium",
    provider: "google",
    name: "Gemini Helium",
    tier: 2,
    standard: { input: 1.5, output: 7.5, cacheRead: 0.075 },
    batch: { input: 0.75, output: 3.75, cacheRead: 0.0375 },
    priceNote: "Implicit caching only. From 2027-01-12, cache writes cost 1.25x base input; current estimate assumes pre-change pricing.",
    sourceUrl: GOOGLE_URL,
    checked: CHECKED,
  },
  {
    id: "google-gemini-3-5-flash-lite",
    apiModelId: "gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    tier: 3,
    standard: { input: 0.3, output: 2.5, cacheRead: 0.03 },
    batch: { input: 0.15, output: 1.25, cacheRead: 0.015 },
    cacheStoragePerMTokHour: 1,
    sourceUrl: GOOGLE_URL,
    checked: CHECKED,
  },
  {
    id: "google-gemini-2-5-flash-lite",
    apiModelId: "gemini-2.5-flash-lite",
    provider: "google",
    name: "Gemini 2.5 Flash-Lite",
    tier: 3,
    standard: { input: 0.1, output: 0.4, cacheRead: 0.01 },
    batch: { input: 0.05, output: 0.2, cacheRead: 0.01 },
    cacheStoragePerMTokHour: 1,
    sourceUrl: GOOGLE_URL,
    checked: CHECKED,
  },

  // Mistral API. Batch is documented at 50% off. Cache + batch stacking is not assumed.
  {
    id: "mistral-large-4",
    apiModelId: "mistral-large-4-0",
    provider: "mistral",
    name: "Mistral Large 4",
    tier: 2,
    standard: { input: 0.7, output: 2.1, cacheRead: 0.07 },
    batch: { input: 0.35, output: 1.05 },
    priceNote: "Batch rate is derived from Mistral's documented 50% discount. Cache + batch stacking is not assumed.",
    sourceUrl: MISTRAL_URL,
    checked: CHECKED,
  },
  {
    id: "mistral-small-4",
    apiModelId: "mistral-small-4-0-26-03",
    provider: "mistral",
    name: "Mistral Small 4",
    tier: 3,
    standard: { input: 0.15, output: 0.6 },
    batch: { input: 0.075, output: 0.3 },
    priceNote: "Batch rate is derived from Mistral's documented 50% discount.",
    sourceUrl: MISTRAL_URL,
    checked: CHECKED,
  },
  {
    id: "mistral-5-flash",
    apiModelId: "mistral-5-flash",
    provider: "mistral",
    name: "Mistral 5 Flash",
    tier: 3,
    standard: { input: 0.21, output: 0.6, cacheRead: 0.025 },
    batch: { input: 0.105, output: 0.3 },
    priceNote: "Batch rate is derived from Mistral's documented 50% discount. Cache + batch stacking is not assumed.",
    sourceUrl: MISTRAL_URL,
    checked: CHECKED,
  },
  {
    id: "mistral-5-nano",
    apiModelId: "mistral-5-nano",
    provider: "mistral",
    name: "Mistral 5 Nano",
    tier: 3,
    standard: { input: 0.105, output: 0.3, cacheRead: 0.0125 },
    batch: { input: 0.0525, output: 0.15 },
    priceNote: "Batch rate is derived from Mistral's documented 50% discount. Cache + batch stacking is not assumed.",
    sourceUrl: MISTRAL_URL,
    checked: CHECKED,
  },

  // DeepSeek — peak rates used as the conservative default. No batch discount listed.
  {
    id: "deepseek-v4-pro",
    apiModelId: "deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    tier: 2,
    standard: { input: 1.32, output: 3.96, cacheRead: 0.044 },
    priceNote: "Peak-hour rates used. Off-peak input/output/cache-hit prices are 50% lower; calculator does not model time-of-day mix.",
    sourceUrl: DEEPSEEK_URL,
    checked: CHECKED,
  },
  {
    id: "deepseek-flash",
    apiModelId: "deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    tier: 3,
    standard: { input: 0.3, output: 1.2, cacheRead: 0.006 },
    priceNote: "Peak-hour rates used. Off-peak input/output/cache-hit prices are 50% lower; calculator does not model time-of-day mix.",
    sourceUrl: DEEPSEEK_URL,
    checked: CHECKED,
  },

  // Groq-hosted open-weight models. Batch and cache discounts do not stack.
  {
    id: "groq-gpt-oss-120b",
    apiModelId: "openai/gpt-oss-120b",
    provider: "groq",
    name: "GPT-OSS 120B (Groq)",
    tier: 2,
    standard: { input: 0.33, output: 0.71, cacheRead: 0.17 },
    batch: { input: 0.165, output: 0.355 },
    sourceUrl: GROQ_URL,
    checked: CHECKED,
  },
  {
    id: "groq-gpt-oss-20b",
    apiModelId: "openai/gpt-oss-20b",
    provider: "groq",
    name: "GPT-OSS 20B (Groq)",
    tier: 3,
    standard: { input: 0.17, output: 0.36, cacheRead: 0.09 },
    batch: { input: 0.085, output: 0.18 },
    sourceUrl: GROQ_URL,
    checked: CHECKED,
  },
];

export function getModel(id: string): ModelPrice {
  const model = MODELS.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

/** Resolve a Meterline internal ID to the exact identifier sent to a provider API. */
export function getApiModelId(id: string): string {
  return getModel(id).apiModelId;
}

/** Resolve an incoming provider API identifier without confusing it with an internal ID. */
export function getModelByApiId(
  provider: ModelPrice["provider"],
  apiModelId: string,
): ModelPrice {
  const model = MODELS.find(
    (candidate) =>
      candidate.provider === provider && candidate.apiModelId === apiModelId,
  );
  if (!model) {
    throw new Error(`Unknown API model id for ${provider}: ${apiModelId}`);
  }
  return model;
}
