import { describe, expect, it } from "vitest";
import {
  BENCHMARK_REGISTRY,
  evaluateModelQuality,
  type BenchmarkRecord,
} from "../lib/engine/quality";
import { calculateLine } from "../lib/engine/calculate";
import type { WorkloadLine } from "../lib/engine/types";

const passing: BenchmarkRecord = {
  modelId: "mistral-5-nano",
  task: "classification",
  score: 94,
  sampleSize: 250,
  datasetId: "meterline-classification-v1",
  evaluatedAt: "2026-12-22",
  modelSnapshot: "mistral-5-nano",
};

describe("quality validation", () => {
  it("starts with no invented benchmark evidence", () => {
    expect(BENCHMARK_REGISTRY).toHaveLength(0);
    expect(evaluateModelQuality("mistral-5-nano", "classification", "good_enough").status)
      .toBe("not_tested");
  });

  it("passes a model only when its task score meets the configured threshold", () => {
    expect(evaluateModelQuality("mistral-5-nano", "classification", "good_enough", [passing]).status)
      .toBe("passed");
    expect(evaluateModelQuality("mistral-5-nano", "classification", "frontier", [passing]).status)
      .toBe("failed");
  });

  it("does not accept incomplete or invalid evidence", () => {
    const invalid = { ...passing, sampleSize: 0 };
    expect(evaluateModelQuality("mistral-5-nano", "classification", "good_enough", [invalid]).status)
      .toBe("not_tested");
  });

  it("does not reuse evidence across workload types", () => {
    expect(evaluateModelQuality("mistral-5-nano", "code", "good_enough", [passing]).status)
      .toBe("not_tested");
  });

  it("allows only benchmark-passing alternatives into the recommendation engine", () => {
    const line: WorkloadLine = {
      id: "quality-integration",
      modelId: "anthropic-opus-5-6",
      requestsPerMonth: 100_000,
      inputTokens: 1_000,
      outputTokens: 250,
      task: "classification",
      quality: "cheapest",
      prefixShare: 0,
      batchableShare: 0,
      routableShare: 0,
    };
    const result = calculateLine(line, [passing]);
    expect(result.recommendedModelId).toBe("mistral-5-nano");
    expect(result.options.every((option) => option.qualityStatus === "passed")).toBe(true);
  });
});
