import type { WorkloadLine } from "./types";

export class InvalidWorkloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidWorkloadError";
  }
}

function assertNonNegative(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new InvalidWorkloadError(`${field} must be a number of 0 or more`);
  }
}

function assertShare(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new InvalidWorkloadError(`${field} must be between 0 and 1`);
  }
}

export function assertValidLine(line: WorkloadLine): void {
  assertNonNegative(line.requestsPerMonth, "requestsPerMonth");
  assertNonNegative(line.inputTokens, "inputTokens");
  assertNonNegative(line.outputTokens, "outputTokens");
  assertShare(line.prefixShare, "prefixShare");
  assertShare(line.batchableShare, "batchableShare");
  if (line.cacheHitRate !== undefined) assertShare(line.cacheHitRate, "cacheHitRate");
  if (line.routableShare !== undefined) assertShare(line.routableShare, "routableShare");
  if (line.committedDiscount !== undefined) assertShare(line.committedDiscount, "committedDiscount");
  if (line.cacheMode !== undefined &&
      line.cacheMode !== "implicit" &&
      line.cacheMode !== "explicit") {
    throw new InvalidWorkloadError("cacheMode must be implicit or explicit");
  }
  if (line.explicitCache) {
    assertNonNegative(line.explicitCache.instancesPerMonth, "explicitCache.instancesPerMonth");
    assertNonNegative(line.explicitCache.retentionHours, "explicitCache.retentionHours");
  }
  if (line.cacheMode === "explicit" && line.prefixShare > 0 && !line.explicitCache) {
    throw new InvalidWorkloadError(
      "explicitCache.instancesPerMonth and explicitCache.retentionHours are required for explicit caching",
    );
  }
}