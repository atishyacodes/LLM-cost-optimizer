import type { Provider, QualityTier } from "../pricing/types";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

export type Lever = "downgrade" | "routing" | "caching" | "batch" | "committed";

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: QualityRequirement;
  /** Share of input tokens that is a repeated prefix, 0 to 1. */
  prefixShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  batchableShare: number;
  /**
   * Observed cache hit probability (0–1). If omitted, Meterline uses the
   * 90% scenario assumption and clearly labels it in the result warnings.
   */
  cacheHitRate?: number;
  /**
   * Share of requests that evaluation/telemetry has shown can be routed to a
   * smaller model. If omitted, the task-level scenario default is used.
   */
  routableShare?: number;
  /**
   * Actual negotiated Meterline committed-capacity discount (0–1).
   * Defaults to zero; it is not a provider discount.
   */
  committedDiscount?: number;
  /**
   * Cache strategy. Omitted or "implicit" uses the probabilistic hit-rate
   * assumption. "explicit" models provider-managed cache objects.
   */
  cacheMode?: "implicit" | "explicit";
  /**
   * Required for explicit caching on models with a storage fee.
   * Counts cache objects created during this workload month and their
   * average lifetime in hours. This is workload data, not a provider default.
   */
  explicitCache?: {
    instancesPerMonth: number;
    retentionHours: number;
  };
}

export interface ModelOption {
  modelId: string;
  name: string;
  provider: Provider;
  tier: QualityTier;
  isCurrent: boolean;
  /** Monthly cost at list price, no levers. */
  listMonthlyCost: number;
  /** Monthly cost with caching and batch applied. */
  optimisedMonthlyCost: number;
  tradeoff: string;
  /** Task-specific benchmark result used to admit this option. */
  qualityStatus: "passed" | "failed" | "not_tested";
  /** Normalized benchmark score (0–100), present when evaluated. */
  qualityScore?: number;
  /** Policy threshold applied to this task and quality requirement. */
  qualityThreshold: number;
}

export interface StageCosts {
  baseline: number;
  afterDowngrade: number;
  afterRouting: number;
  afterCaching: number;
  afterBatch: number;
  afterCommitted: number;
}

export interface LineResult {
  lineId: string;
  currentModelId: string;
  recommendedModelId: string;
  routing: { targetModelId: string; share: number } | null;
  stages: StageCosts;
  /** Marginal saving of each lever, applied in order. They sum to totalSavings. */
  savings: Record<Lever, number>;
  /** baseline - afterBatch: what the tool finds without Meterline's discount. */
  savingsExcludingMeterline: number;
  /** baseline - afterCommitted. */
  totalSavings: number;
  reason: string;
  options: ModelOption[];
  warnings: string[];
}

export type Verdict = "high" | "moderate" | "minimal";

export interface WorkloadResult {
  lines: LineResult[];
  stages: StageCosts;
  savings: Record<Lever, number>;
  monthlySavingsExcludingMeterline: number;
  monthlySavings: number;
  annualSavings: number;
  verdict: Verdict;
}