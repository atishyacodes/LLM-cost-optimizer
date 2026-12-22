import type { QualityTier } from "../pricing/types";
import type { QualityRequirement, TaskType } from "./types";

/** Assumed share of cached-prefix tokens that are cache reads for implicit caching only. */
export const CACHE_HIT_RATE = 0.9;

/**
 * No committed-capacity discount is assumed unless the workload supplies a
 * negotiated value. This avoids presenting a hypothetical Meterline offer as
 * a guaranteed reduction in provider spend.
 */
export const DEFAULT_COMMITTED_DISCOUNT = 0;

/** Legacy export retained for callers; the safe default is now zero. */
export const COMMITTED_DISCOUNT = DEFAULT_COMMITTED_DISCOUNT;


/** Total saving above this per month: surface Meterline prominently. */
export const HIGH_SAVINGS_USD = 1000;

/** Lever savings below this per month: say honestly there is little to gain. */
export const MINIMAL_SAVINGS_USD = 50;

/**
 * Share of requests assumed easy enough to route to a small model.
 * ASSUMPTIONS, to be explained in ARCHITECTURE.md: high for narrow tasks
 * (classification), low where one hard request can ruin the output (agentic).
 */
export const ROUTABLE_SHARE: Record<TaskType, number> = {
  classification: 0.8,
  chat: 0.5,
  summarisation: 0.5,
  rag: 0.4,
  code: 0.2,
  agentic: 0.1,
};

/**
 * Worst quality tier acceptable for each task and requirement (higher = smaller models allowed).
 * PROVISIONAL: each value needs a benchmark or provider-doc source in MODEL_TIERS.md.
 */
export const MAX_TIER: Record<TaskType, Record<QualityRequirement, QualityTier>> = {
  chat: { frontier: 1, good_enough: 2, cheapest: 3 },
  classification: { frontier: 1, good_enough: 3, cheapest: 3 },
  summarisation: { frontier: 1, good_enough: 2, cheapest: 3 },
  code: { frontier: 1, good_enough: 2, cheapest: 2 },
  rag: { frontier: 1, good_enough: 2, cheapest: 3 },
  agentic: { frontier: 1, good_enough: 1, cheapest: 2 },
};

/** The order levers are applied, and why. Shown on the results page and in ARCHITECTURE.md. */
export const LEVER_ORDER: readonly { lever: string; why: string }[] = [
  {
    lever: "downgrade",
    why: "Changes which model serves the traffic, so every later price depends on it.",
  },
  {
    lever: "routing",
    why: "Splits the remaining traffic between the chosen model and a small model.",
  },
  {
    lever: "caching",
    why: "Uses the cache prices of whichever models now serve the traffic, never of the model you replaced.",
  },
  {
    lever: "batch",
    why: "Applies to the cached price, using each provider's real rule for combining batch with caching.",
  },
  {
    lever: "committed",
    why: "A flat discount on whatever you would still spend, so it goes last.",
  },
];