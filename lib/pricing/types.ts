export type Provider =
  | "anthropic"
  | "openai"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

/** 1 = frontier, 2 = strong general model, 3 = small / efficient model. */
export type QualityTier = 1 | 2 | 3;

/** Prices in USD per 1M tokens. */
export interface Rates {
  input: number;
  output: number;
  /** Price for a cached-prefix read. Undefined = no caching discount. */
  cacheRead?: number;
  /** Price for writing the prefix to cache. Undefined = billed as normal input. */
  cacheWrite?: number;
}

export interface ModelPrice {
  /** Stable internal key used by Meterline's workload records. */
  id: string;
  /** Exact provider API model ID or documented API alias. */
  apiModelId: string;
  provider: Provider;
  name: string;
  /** PROVISIONAL until MODEL_TIERS.md backs each placement with benchmark evidence. */
  tier: QualityTier;
  standard: Rates;
  /** Undefined = the provider has no batch discount for this model. */
  batch?: Rates;
  /** Above this prompt length, a different complete rate card applies. */
  longContext?: {
    thresholdTokens: number;
    standard: Rates;
    batch?: Rates;
  };
  /** USD per 1M cached tokens per hour, for providers that charge explicit cache storage. */
  cacheStoragePerMTokHour?: number;
  /** Caveats that cannot yet be represented by the calculator's rate fields. */
  priceNote?: string;
  sourceUrl: string;
  /** Date the price was checked, YYYY-MM-DD. */
  checked: string;
}
