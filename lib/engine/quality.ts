import type { QualityRequirement, TaskType } from "./types";

export interface BenchmarkRecord {
  modelId: string;
  task: TaskType;
  score: number;
  sampleSize: number;
  datasetId: string;
  evaluatedAt: string;
  modelSnapshot: string;
}

/**
 * Meterline-owned evidence only. Keep empty until real, reproducible evaluations
 * have been run; never populate this with provider marketing claims.
 */
export const BENCHMARK_REGISTRY: readonly BenchmarkRecord[] = [];

export type QualityEvaluation =
  | { status: "passed"; score: number; threshold: number; record: BenchmarkRecord }
  | { status: "failed"; score: number; threshold: number; record: BenchmarkRecord }
  | { status: "not_tested"; threshold: number; reason: string };

/**
 * Initial acceptance thresholds are policy defaults, not measured facts.
 * Teams should set these before running an evaluation and version them with
 * the dataset. Score is a normalized 0–100 task-specific rubric/metric.
 */
export const QUALITY_THRESHOLDS: Record<TaskType, Record<QualityRequirement, number>> = {
  chat: { frontier: 90, good_enough: 80, cheapest: 70 },
  classification: { frontier: 98, good_enough: 90, cheapest: 80 },
  summarisation: { frontier: 90, good_enough: 80, cheapest: 70 },
  code: { frontier: 95, good_enough: 85, cheapest: 75 },
  rag: { frontier: 95, good_enough: 85, cheapest: 75 },
  agentic: { frontier: 95, good_enough: 90, cheapest: 80 },
};

export function evaluateModelQuality(
  modelId: string,
  task: TaskType,
  requirement: QualityRequirement,
  records: readonly BenchmarkRecord[] = BENCHMARK_REGISTRY,
): QualityEvaluation {
  const threshold = QUALITY_THRESHOLDS[task][requirement];
  const record = [...records]
    .filter((item) => item.modelId === modelId && item.task === task)
    .sort((a, b) => b.evaluatedAt.localeCompare(a.evaluatedAt))[0];

  if (!record) {
    return { status: "not_tested", threshold, reason: "No task-specific benchmark record is available." };
  }
  if (!Number.isFinite(record.score) || record.score < 0 || record.score > 100 ||
      !Number.isInteger(record.sampleSize) || record.sampleSize < 1 ||
      !record.datasetId.trim() || !record.modelSnapshot.trim()) {
    return { status: "not_tested", threshold, reason: "Benchmark record is incomplete or invalid." };
  }
  return record.score >= threshold
    ? { status: "passed", score: record.score, threshold, record }
    : { status: "failed", score: record.score, threshold, record };
}
