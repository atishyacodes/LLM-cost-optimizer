import type { ModelPrice, Rates } from "../pricing/types";
import { CACHE_HIT_RATE } from "./assumptions";
import type { WorkloadLine } from "./types";

const PER_MILLION = 1_000_000;

export interface CostOptions {
  cache: boolean;
  batch: boolean;
}

export const PLAIN: CostOptions = { cache: false, batch: false };

type TokenProfile = Pick<
  WorkloadLine,
  | "inputTokens"
  | "outputTokens"
  | "prefixShare"
  | "batchableShare"
  | "cacheMode"
  | "explicitCache"
  | "cacheHitRate"
>;

/** Cost of one request using probabilistic/implicit prefix caching. */
function implicitRequestCost(
  rates: Rates,
  profile: TokenProfile,
  cache: boolean,
): number {
  const prefixTokens = cache ? profile.inputTokens * profile.prefixShare : 0;
  const plainInputTokens = profile.inputTokens - prefixTokens;
  const readPrice = rates.cacheRead ?? rates.input;
  const writePrice = rates.cacheWrite ?? rates.input;
  const hitRate = profile.cacheHitRate ?? CACHE_HIT_RATE;
  const prefixPrice =
    hitRate * readPrice + (1 - hitRate) * writePrice;
  const perMillion =
    plainInputTokens * rates.input +
    prefixTokens * prefixPrice +
    profile.outputTokens * rates.output;
  return perMillion / PER_MILLION;
}

/** Cost of one uncached request; used for ordinary and non-cacheable batch traffic. */
function plainRequestCost(rates: Rates, profile: TokenProfile): number {
  return (
    profile.inputTokens * rates.input +
    profile.outputTokens * rates.output
  ) / PER_MILLION;
}

/**
 * Explicit cache economics for a model with a storage fee:
 * - create each cache object once at the standard input rate;
 * - bill every request that references it at the cached-input rate;
 * - bill storage by cached MTok-hours;
 * - do not assume the cache can be combined with batch traffic.
 */
function explicitCacheCost(
  model: ModelPrice,
  rates: Rates,
  requests: number,
  profile: TokenProfile,
): number {
  const cache = profile.explicitCache;
  if (!cache) {
    throw new Error(
      "Explicit cache pricing requires instancesPerMonth and retentionHours.",
    );
  }
  if (rates.cacheRead === undefined || model.cacheStoragePerMTokHour === undefined) {
    throw new Error(`${model.name} does not have a complete explicit-cache price card.`);
  }

  const prefixTokens = profile.inputTokens * profile.prefixShare;
  const nonPrefixTokens = profile.inputTokens - prefixTokens;
  const cacheWrite = cache.instancesPerMonth * prefixTokens * rates.input;
  const cacheReads = requests * prefixTokens * rates.cacheRead;
  const ordinaryInput = requests * nonPrefixTokens * rates.input;
  const output = requests * profile.outputTokens * rates.output;
  const storage =
    (prefixTokens / PER_MILLION) *
    cache.instancesPerMonth *
    cache.retentionHours *
    model.cacheStoragePerMTokHour;

  return (cacheWrite + cacheReads + ordinaryInput + output) / PER_MILLION + storage;
}

/**
 * Monthly cost of sending `requests` requests to one model.
 * Implicit caching uses a configurable-by-code hit-rate assumption. Explicit
 * caching uses cache-object creation count and retention duration supplied
 * with the workload. Batch traffic is kept separate from explicit caches.
 */
export function segmentCost(
  model: ModelPrice,
  requests: number,
  profile: TokenProfile,
  options: CostOptions,
): number {
  if (requests <= 0) return 0;

  const isLongContext =
    model.longContext !== undefined &&
    profile.inputTokens > model.longContext.thresholdTokens;
  const standardRates = isLongContext && model.longContext
    ? model.longContext.standard
    : model.standard;
  const batchRates = options.batch
    ? (isLongContext ? model.longContext?.batch : model.batch)
    : undefined;
  const batchRequests = batchRates ? requests * profile.batchableShare : 0;
  const standardRequests = requests - batchRequests;

  const costWithoutCache = (): number => {
    const standardPart = standardRequests * plainRequestCost(standardRates, profile);
    const batchPart = batchRates && batchRequests > 0
      ? batchRequests * plainRequestCost(batchRates, profile)
      : 0;
    return standardPart + batchPart;
  };

  if (!options.cache || profile.prefixShare === 0) return costWithoutCache();

  if (profile.cacheMode === "explicit") {
    // Explicit Google-style cache objects have separate creation and storage
    // economics. Never silently reinterpret an unsupported explicit-cache
    // request as probabilistic implicit caching.
    if (
      model.cacheStoragePerMTokHour === undefined ||
      standardRates.cacheRead === undefined
    ) {
      return costWithoutCache();
    }
    const cachedStandardPart = standardRequests > 0
      ? explicitCacheCost(model, standardRates, standardRequests, profile)
      : 0;
    // Explicit cache pricing is not assumed to stack with batch traffic.
    const batchPart = batchRates && batchRequests > 0
      ? batchRequests * plainRequestCost(batchRates, profile)
      : 0;
    return Math.min(costWithoutCache(), cachedStandardPart + batchPart);
  }

  // Implicit caching uses the workload's observed hit rate, or the labelled
  // scenario default when telemetry has not been supplied.

  const costWithImplicitCache = (): number => {
    const standardPart =
      standardRequests * implicitRequestCost(standardRates, profile, true);
    let batchPart = 0;
    if (batchRates && batchRequests > 0) {
      batchPart =
        batchRequests *
        Math.min(
          implicitRequestCost(batchRates, profile, true),
          implicitRequestCost(standardRates, profile, true),
        );
    }
    return standardPart + batchPart;
  };

  return Math.min(costWithoutCache(), costWithImplicitCache());
}

export function monthlyCost(
  model: ModelPrice,
  line: WorkloadLine,
  options: CostOptions,
): number {
  return segmentCost(model, line.requestsPerMonth, line, options);
}
