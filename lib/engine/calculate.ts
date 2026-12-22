import { MODELS, getModel } from "../pricing/models";
import type { ModelPrice } from "../pricing/types";
import {
  DEFAULT_COMMITTED_DISCOUNT,
  HIGH_SAVINGS_USD,
  MAX_TIER,
  MINIMAL_SAVINGS_USD,
  ROUTABLE_SHARE,
} from "./assumptions";
import { PLAIN, monthlyCost, segmentCost } from "./cost";
import type { CostOptions } from "./cost";
import type {
  Lever,
  LineResult,
  ModelOption,
  StageCosts,
  Verdict,
  WorkloadLine,
  WorkloadResult,
} from "./types";
import { assertValidLine } from "./validate";
import { BENCHMARK_REGISTRY, evaluateModelQuality } from "./quality";
import type { BenchmarkRecord } from "./quality";

const FULL: CostOptions = { cache: true, batch: true };
const CACHE_ONLY: CostOptions = { cache: true, batch: false };
const EPSILON = 1e-9;

function optimisedCost(model: ModelPrice, line: WorkloadLine): number {
  return monthlyCost(model, line, FULL);
}

function cheapest(models: ModelPrice[], line: WorkloadLine): ModelPrice | undefined {
  return [...models].sort(
    (a, b) =>
      optimisedCost(a, line) - optimisedCost(b, line) ||
      monthlyCost(a, line, PLAIN) - monthlyCost(b, line, PLAIN) ||
      a.id.localeCompare(b.id),
  )[0];
}

function money(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

function tradeoffFor(model: ModelPrice, line: WorkloadLine): string {
  const notes: string[] = [];
  if (model.tier === 1) {
    notes.push("Frontier quality at the highest price");
  } else if (model.tier === 2) {
    notes.push("Strong general model, may trail frontier models on the hardest requests");
  } else {
    notes.push("Fastest and cheapest, so test it on your own prompts first");
  }
  if (line.batchableShare > 0 && !model.batch) {
    notes.push("no batch discount");
  }
  if (line.prefixShare > 0 && model.standard.cacheRead === undefined) {
    notes.push("no caching discount");
  }
  return `${notes[0]}${notes.length > 1 ? `; ${notes.slice(1).join("; ")}` : ""}.`;
}

function buildOptions(
  eligible: ModelPrice[],
  current: ModelPrice,
  line: WorkloadLine,
  records: readonly BenchmarkRecord[],
): ModelOption[] {
  return [...eligible]
    .sort(
      (a, b) =>
        optimisedCost(a, line) - optimisedCost(b, line) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 3)
    .map((model) => {
      const quality = evaluateModelQuality(model.id, line.task, line.quality, records);
      return ({
      modelId: model.id,
      name: model.name,
      provider: model.provider,
      tier: model.tier,
      isCurrent: model.id === current.id,
      listMonthlyCost: monthlyCost(model, line, PLAIN),
      optimisedMonthlyCost: optimisedCost(model, line),
      tradeoff: tradeoffFor(model, line),
      qualityStatus: quality.status,
      ...(quality.status === "passed" || quality.status === "failed" ? { qualityScore: quality.score } : {}),
      qualityThreshold: quality.threshold,
    });
    });
}

function buildWarnings(models: ModelPrice[], line: WorkloadLine): string[] {
  const warnings: string[] = [];
  if (line.prefixShare > 0 && line.cacheMode !== "explicit" && line.cacheHitRate === undefined) {
    warnings.push("Caching estimate assumes a 90% cache-hit rate. Replace it with observed cache_read/cache_creation telemetry for a measured estimate.");
  }
  if (line.cacheMode === "explicit" && models.some((model) => model.cacheStoragePerMTokHour === undefined)) {
    warnings.push("Explicit cache storage is not priced for every model in this recommendation; unsupported models are costed without caching.");
  }
  if (line.routableShare === undefined && ROUTABLE_SHARE[line.task] > 0) {
    warnings.push(`Routing estimate assumes ${Math.round(ROUTABLE_SHARE[line.task] * 100)}% of requests can use a smaller model. Validate this share with task-specific evaluations before treating savings as measured.`);
  } else if (line.routableShare !== undefined && line.routableShare > 0) {
    warnings.push(`Routing uses your supplied ${Math.round(line.routableShare * 100)}% share; validate it with task-specific evaluations and production quality metrics.`);
  }
  if (line.batchableShare > 0) {
    warnings.push("Batch savings depend on endpoint/model eligibility and the workload tolerating the provider's asynchronous completion window; verify both before deployment.");
  }
  if (line.committedDiscount === undefined) {
    warnings.push("No committed-capacity discount is assumed. Enter a negotiated discount only when it is contractually available.");
  }
  if (line.cacheMode === "explicit" && line.explicitCache) {
    warnings.push(
      `Explicit cache estimate assumes ${line.explicitCache.instancesPerMonth} cache object(s) per month with ${line.explicitCache.retentionHours} average storage hour(s) each; batch traffic is not assumed to use the explicit cache.`,
    );
  }
  for (const model of models) {
    if (
      line.cacheMode === "explicit" &&
      line.prefixShare > 0 &&
      model.cacheStoragePerMTokHour === undefined
    ) {
      warnings.push(
        `${model.name}: no explicit cache-storage rate is available; the estimate excludes caching for this model.`,
      );
    }
    const threshold = model.longContext?.thresholdTokens;
    if (threshold !== undefined && line.inputTokens > threshold) {
      warnings.push(
        `${model.name}: prompt exceeds ${threshold.toLocaleString("en-US")} tokens; the estimate applies the provider's long-context rates to the whole request.`,
      );
    }
    if (model.priceNote) {
      warnings.push(`${model.name}: ${model.priceNote}`);
    }
  }
  return warnings;
}

export function calculateLine(
  line: WorkloadLine,
  records: readonly BenchmarkRecord[] = BENCHMARK_REGISTRY,
): LineResult {
  assertValidLine(line);
  const current = getModel(line.modelId);
  const requests = line.requestsPerMonth;

  const baseline = monthlyCost(current, line, PLAIN);

  // 1. Downgrade: cheapest model that still meets the quality requirement.
  const maxTier = MAX_TIER[line.task][line.quality];
  // Tier is only a provisional coarse guardrail. A model is eligible for
  // substitution only after a valid task-specific benchmark passes the bar.
  const eligible = MODELS.filter((m) =>
    m.tier <= maxTier &&
    evaluateModelQuality(m.id, line.task, line.quality, records).status === "passed"
  );
  const candidate = cheapest(eligible, line);
  let recommended = current;
  if (
    candidate &&
    candidate.id !== current.id &&
    monthlyCost(candidate, line, PLAIN) < baseline - EPSILON &&
    optimisedCost(candidate, line) < optimisedCost(current, line) - EPSILON
  ) {
    recommended = candidate;
  }
  const afterDowngrade = monthlyCost(recommended, line, PLAIN);

  // 2. Routing: send the easy share to the cheapest small model.
  const easyShare = line.routableShare ?? ROUTABLE_SHARE[line.task];
  const routeTarget = cheapest(
    MODELS.filter((m) =>
      m.tier === 3 &&
      m.id !== recommended.id &&
      evaluateModelQuality(m.id, line.task, line.quality, records).status === "passed"
    ),
    line,
  );
  let routedShare = 0;
  let target: ModelPrice | undefined;
  if (
    routeTarget &&
    easyShare > 0 &&
    monthlyCost(routeTarget, line, PLAIN) <
      monthlyCost(recommended, line, PLAIN) - EPSILON &&
    optimisedCost(routeTarget, line) <
      optimisedCost(recommended, line) - EPSILON
  ) {
    routedShare = easyShare;
    target = routeTarget;
  }
  const segments: { model: ModelPrice; requests: number }[] = [
    { model: recommended, requests: requests * (1 - routedShare) },
  ];
  if (target) {
    segments.push({ model: target, requests: requests * routedShare });
  }
  const costOf = (options: CostOptions): number =>
    segments.reduce(
      (sum, s) => sum + segmentCost(s.model, s.requests, line, options),
      0,
    );
  const afterRouting = costOf(PLAIN);

  // 3. Caching, then 4. batch, both on the models that now serve the traffic.
  const afterCaching = costOf(CACHE_ONLY);
  const afterBatch = costOf(FULL);

  // 5. Meterline's committed-capacity discount on what is left.
  const committedDiscount = line.committedDiscount ?? DEFAULT_COMMITTED_DISCOUNT;
  const afterCommitted = afterBatch * (1 - committedDiscount);

  const stages: StageCosts = {
    baseline,
    afterDowngrade,
    afterRouting,
    afterCaching,
    afterBatch,
    afterCommitted,
  };
  const savings: Record<Lever, number> = {
    downgrade: baseline - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    caching: afterRouting - afterCaching,
    batch: afterCaching - afterBatch,
    committed: afterBatch - afterCommitted,
  };

  const steps: string[] = [];
  if (recommended.id !== current.id) steps.push(`move to ${recommended.name}`);
  if (target) {
    steps.push(
      `route ${Math.round(routedShare * 100)}% of easy requests to ${target.name}`,
    );
  }
  if (savings.caching > EPSILON) steps.push("cache the repeated prefix");
  if (savings.batch > EPSILON) steps.push("batch the traffic that can wait");
  const leverSavings = baseline - afterBatch;
  const reason = steps.length
    ? `${steps.join(", ").replace(/^./, (c) => c.toUpperCase())} to save about ${money(leverSavings)} a month.`
    : "Already on the cheapest model that meets your quality bar, with no caching or batch savings available.";

  const touched = [current, recommended, ...(target ? [target] : [])];
  const currentQuality = evaluateModelQuality(current.id, line.task, line.quality, records);
  const qualityWarnings = currentQuality.status === "not_tested"
    ? [`${current.name}: not tested for ${line.task}; no benchmark-verified substitution or routing is enabled. Current model is retained as the baseline.`]
    : currentQuality.status === "failed"
      ? [`${current.name}: failed the ${line.task} quality threshold (${currentQuality.score}/100; required ${currentQuality.threshold}/100). Current model is retained as the baseline.`]
      : [];
  return {
    lineId: line.id,
    currentModelId: current.id,
    recommendedModelId: recommended.id,
    routing: target ? { targetModelId: target.id, share: routedShare } : null,
    stages,
    savings,
    savingsExcludingMeterline: leverSavings,
    totalSavings: baseline - afterCommitted,
    reason,
    options: buildOptions(eligible, current, line, records),
    warnings: [...new Set([...buildWarnings(touched, line), ...qualityWarnings])],
  };
}

function sumStages(results: LineResult[]): StageCosts {
  const total: StageCosts = {
    baseline: 0,
    afterDowngrade: 0,
    afterRouting: 0,
    afterCaching: 0,
    afterBatch: 0,
    afterCommitted: 0,
  };
  for (const r of results) {
    total.baseline += r.stages.baseline;
    total.afterDowngrade += r.stages.afterDowngrade;
    total.afterRouting += r.stages.afterRouting;
    total.afterCaching += r.stages.afterCaching;
    total.afterBatch += r.stages.afterBatch;
    total.afterCommitted += r.stages.afterCommitted;
  }
  return total;
}

export function calculateWorkload(
  lines: WorkloadLine[],
  records: readonly BenchmarkRecord[] = BENCHMARK_REGISTRY,
): WorkloadResult {
  const results = lines.map((line) => calculateLine(line, records));
  const stages = sumStages(results);
  const savings: Record<Lever, number> = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };
  for (const r of results) {
    for (const lever of Object.keys(savings) as Lever[]) {
      savings[lever] += r.savings[lever];
    }
  }
  const monthlySavings = stages.baseline - stages.afterCommitted;
  const monthlySavingsExcludingMeterline = stages.baseline - stages.afterBatch;
  let verdict: Verdict = "moderate";
  if (monthlySavings > HIGH_SAVINGS_USD) verdict = "high";
  else if (monthlySavingsExcludingMeterline < MINIMAL_SAVINGS_USD) {
    verdict = "minimal";
  }
  return {
    lines: results,
    stages,
    savings,
    monthlySavingsExcludingMeterline,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    verdict,
  };
}