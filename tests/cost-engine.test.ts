import { describe, expect, it } from "vitest";
import {
  COMMITTED_DISCOUNT,
  InvalidWorkloadError,
  PLAIN,
  calculateLine,
  calculateWorkload,
  monthlyCost,
} from "../lib/engine";
import type { WorkloadLine } from "../lib/engine";
import { MODELS, getApiModelId, getModel, getModelByApiId } from "../lib/pricing/models";
import type { BenchmarkRecord } from "../lib/engine/quality";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    modelId: "anthropic-sonnet-5-6",
    requestsPerMonth: 100_000,
    inputTokens: 1000,
    outputTokens: 500,
    task: "chat",
    quality: "good_enough",
    prefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

const sonnet = getModel("anthropic-sonnet-5-6");
const groq120 = getModel("groq-gpt-oss-120b");

describe("current cost", () => {
  it("prices a line from published per-token rates", () => {
    // 100M input tokens at $2 + 50M output tokens at $10
    expect(monthlyCost(sonnet, makeLine(), PLAIN)).toBeCloseTo(700, 6);
  });
});

describe("long-context pricing", () => {
  it("applies Anthropic Haiku's higher rates to the entire request above 100k", () => {
    const haiku = getModel("anthropic-haiku-5-5");
    const line = makeLine({
      modelId: haiku.id,
      requestsPerMonth: 1,
      inputTokens: 100_001,
      outputTokens: 100,
    });
    expect(monthlyCost(haiku, line, PLAIN)).toBeCloseTo(
      (100_001 * 0.5 + 100 * 2.5) / 1_000_000,
      9,
    );
  });

  it("applies OpenAI long-context rates to input and output above 272k", () => {
    const astra = getModel("openai-gpt-6-3-astra");
    const line = makeLine({
      modelId: astra.id,
      requestsPerMonth: 1,
      inputTokens: 272_001,
      outputTokens: 100,
    });
    expect(monthlyCost(astra, line, PLAIN)).toBeCloseTo(
      (272_001 * 16 + 100 * 60) / 1_000_000,
      9,
    );
  });
});

describe("caching", () => {
  it("uses the provider's real cache read and write prices", () => {
    const line = makeLine({ prefixShare: 0.8 });
    // 200 plain tokens at $2, 800 prefix tokens at 0.9 x $0.10 + 0.1 x $2.50,
    // 500 output tokens at $10, per request, times 100k requests.
    const cached = monthlyCost(sonnet, line, { cache: true, batch: false });
    expect(cached).toBeCloseTo(567.2, 6);
  });

  it("uses a workload-specific observed cache hit rate when supplied", () => {
    const line = makeLine({ prefixShare: 0.8, cacheHitRate: 0.5 });
    const cached = monthlyCost(sonnet, line, { cache: true, batch: false });
    // 200 plain tokens at $2 + 800 prefix tokens at 0.5 x $0.10 + 0.5 x $2.50,
    // 500 output tokens at $10, per request, times 100k requests.
    expect(cached).toBeCloseTo(644, 6);
  });

  it("never reports caching as a cost when it would be more expensive", () => {
    // 1% hit-rate economics do not apply here, but a tiny prefix on a model with
    // a write premium must not make the bill larger than not caching.
    const line = makeLine({ prefixShare: 0.01, inputTokens: 100 });
    const plain = monthlyCost(sonnet, line, PLAIN);
    const cached = monthlyCost(sonnet, line, { cache: true, batch: false });
    expect(cached).toBeLessThanOrEqual(plain);
  });
});

describe("explicit cache storage", () => {
  const flashLite = getModel("google-gemini-3-5-flash-lite");
  const explicitLine = makeLine({
    modelId: flashLite.id,
    requestsPerMonth: 10_000,
    inputTokens: 10_000,
    outputTokens: 500,
    prefixShare: 0.5,
    cacheMode: "explicit",
    explicitCache: { instancesPerMonth: 2, retentionHours: 4 },
  });

  it("prices cache creation, reads, and storage using supplied lifecycle data", () => {
    // $15 ordinary input + $1.50 cached reads + $0.003 cache creation
    // + $12.50 output + $0.04 storage.
    expect(monthlyCost(flashLite, explicitLine, { cache: true, batch: false }))
      .toBeCloseTo(29.043, 9);
  });

  it("changes storage cost linearly with retention duration", () => {
    const fourHours = monthlyCost(flashLite, explicitLine, { cache: true, batch: false });
    const eightHours = monthlyCost(
      flashLite,
      {
        ...explicitLine,
        explicitCache: { instancesPerMonth: 2, retentionHours: 8 },
      },
      { cache: true, batch: false },
    );
    expect(eightHours - fourHours).toBeCloseTo(0.04, 9);
  });

  it("requires explicit cache lifecycle inputs", () => {
    expect(() =>
      calculateLine({
        ...explicitLine,
        explicitCache: undefined,
      }),
    ).toThrow(/required for explicit caching/);
  });

  it("does not pretend unsupported explicit caches are implicit caches", () => {
    const anthropicLine = makeLine({
      modelId: sonnet.id,
      requestsPerMonth: 10_000,
      prefixShare: 0.8,
      cacheMode: "explicit",
      explicitCache: { instancesPerMonth: 1, retentionHours: 1 },
    });
    const plain = monthlyCost(sonnet, anthropicLine, PLAIN);
    const explicit = monthlyCost(sonnet, anthropicLine, { cache: true, batch: false });
    expect(explicit).toBeCloseTo(plain, 9);
  });

  it("does not apply explicit caching to batch-eligible requests", () => {
    const allBatchable = {
      ...explicitLine,
      batchableShare: 1,
    };
    const actual = monthlyCost(flashLite, allBatchable, { cache: true, batch: true });
    const batchPlain = monthlyCost(
      flashLite,
      { ...allBatchable, cacheMode: "implicit", prefixShare: 0 },
      { cache: false, batch: true },
    );
    expect(actual).toBeCloseTo(batchPlain, 9);
  });
});

describe("batch", () => {
  it("applies the batch rate only to the share that can wait", () => {
    const line = makeLine({ batchableShare: 0.5 });
    // Half at $700 per 100k requests, half at the 50%-off batch price.
    expect(monthlyCost(sonnet, line, { cache: false, batch: true })).toBeCloseTo(525, 6);
  });

  it("stacks batch and caching where the provider allows it", () => {
    const line = makeLine({ prefixShare: 0.8, batchableShare: 1 });
    const both = monthlyCost(sonnet, line, { cache: true, batch: true });
    const batchOnly = monthlyCost(sonnet, line, { cache: false, batch: true });
    const cacheOnly = monthlyCost(sonnet, line, { cache: true, batch: false });
    expect(both).toBeCloseTo(283.6, 6);
    expect(both).toBeLessThan(batchOnly);
    expect(both).toBeLessThan(cacheOnly);
  });

  it("does not stack batch with caching on Groq", () => {
    const line = makeLine({
      modelId: groq120.id,
      prefixShare: 0.8,
      batchableShare: 1,
    });
    const both = monthlyCost(groq120, line, { cache: true, batch: true });
    const batchOnly = monthlyCost(groq120, line, { cache: false, batch: true });
    expect(both).toBeCloseTo(batchOnly, 9);
    expect(both).toBeCloseTo(34.25, 6);
  });
});

describe("levers are not double-counted", () => {
  const line = makeLine({
    modelId: "anthropic-fable-5-2",
    prefixShare: 0.8,
    batchableShare: 0.5,
    committedDiscount: 0.2,
  });

  it("lever savings add up exactly to the total saving", () => {
    const result = calculateLine(line);
    const sum = Object.values(result.savings).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(result.totalSavings, 6);
    for (const value of Object.values(result.savings)) {
      expect(value).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it("keeps the incumbent as the baseline until a replacement passes quality validation", () => {
    const result = calculateLine(line);
    expect(result.recommendedModelId).toBe("anthropic-fable-5-2");
    const incumbent = getModel("anthropic-fable-5-2");
    const cachingOnIncumbent =
      monthlyCost(incumbent, line, PLAIN) -
      monthlyCost(incumbent, line, { cache: true, batch: false });
    expect(result.savings.caching).toBeCloseTo(cachingOnIncumbent, 6);
  });

  it("applies Meterline's discount last, to the remaining spend only", () => {
    const result = calculateLine(line);
    expect(result.stages.afterCommitted).toBeCloseTo(
      result.stages.afterBatch * (1 - (line.committedDiscount ?? COMMITTED_DISCOUNT)),
      6,
    );
    expect(result.savings.committed).toBeCloseTo(
      result.stages.afterBatch * (line.committedDiscount ?? COMMITTED_DISCOUNT),
      6,
    );
  });

  it("never costs more after a lever than before it", () => {
    const s = calculateLine(line).stages;
    expect(s.afterDowngrade).toBeLessThanOrEqual(s.baseline);
    expect(s.afterRouting).toBeLessThanOrEqual(s.afterDowngrade);
    expect(s.afterCaching).toBeLessThanOrEqual(s.afterRouting);
    expect(s.afterBatch).toBeLessThanOrEqual(s.afterCaching);
    expect(s.afterCommitted).toBeLessThanOrEqual(s.afterBatch);
  });
});

describe("assumption controls", () => {
  it("does not apply a committed discount unless one is supplied", () => {
    const result = calculateLine(makeLine({ modelId: "anthropic-fable-5-2" }));
    expect(result.stages.afterCommitted).toBeCloseTo(result.stages.afterBatch, 9);
    expect(result.savings.committed).toBeCloseTo(0, 9);
    expect(result.warnings.some((warning) => warning.includes("No committed-capacity discount"))).toBe(true);
  });

  it("allows routing to be disabled or overridden per workload", () => {
    const noRouting = calculateLine(makeLine({
      modelId: "anthropic-fable-5-2",
      quality: "frontier",
      routableShare: 0,
    }));
    expect(noRouting.routing).toBeNull();

    const customRouting = calculateLine(makeLine({
      modelId: "anthropic-fable-5-2",
      quality: "frontier",
      routableShare: 0.25,
    }));
    expect(customRouting.routing).toBeNull();
  });

  it("validates workload-level assumption overrides", () => {
    expect(() => calculateLine(makeLine({ cacheHitRate: 1.1 }))).toThrow(InvalidWorkloadError);
    expect(() => calculateLine(makeLine({ routableShare: -0.1 }))).toThrow(InvalidWorkloadError);
    expect(() => calculateLine(makeLine({ committedDiscount: 1.1 }))).toThrow(InvalidWorkloadError);
  });

  it("warns when caching and routing rely on scenario assumptions", () => {
    const result = calculateLine(makeLine({
      modelId: "anthropic-fable-5-2",
      prefixShare: 0.8,
    }));
    expect(result.warnings.some((warning) => warning.includes("90% cache-hit rate"))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes("Routing estimate assumes"))).toBe(true);
  });
});

describe("recommendations", () => {
  it("never moves a must-stay-frontier line below tier 1", () => {
    const result = calculateLine(
      makeLine({ modelId: "anthropic-fable-5-2", quality: "frontier" }),
    );
    expect(getModel(result.recommendedModelId).tier).toBe(1);
  });

  it("does not route requests to an unbenchmarked model, even under a frontier requirement", () => {
    const result = calculateLine(
      makeLine({ modelId: "anthropic-fable-5-2", quality: "frontier" }),
    );
    expect(result.routing).toBeNull();
    expect(result.recommendedModelId).toBe("anthropic-fable-5-2");
    expect(result.warnings.some((warning) => warning.includes("not tested"))).toBe(true);
  });

  it("reports no invented savings when the setup is already efficient", () => {
    const result = calculateWorkload([
      makeLine({
        modelId: "mistral-5-nano",
        task: "classification",
        quality: "cheapest",
        inputTokens: 1000,
        outputTokens: 200,
      }),
    ]);
    expect(result.monthlySavingsExcludingMeterline).toBeCloseTo(0, 9);
    expect(result.lines[0]?.routing).toBeNull();
    expect(result.verdict).toBe("minimal");
  });

  it("flags high-savings workloads when task-specific benchmark evidence is supplied", () => {
    // Synthetic evidence is intentionally local to this test. Production's
    // BENCHMARK_REGISTRY remains empty until real evaluations are performed.
    const chatBenchmarkFixtures: BenchmarkRecord[] = MODELS.map((model) => ({
      modelId: model.id,
      task: "chat",
      score: 85,
      sampleSize: 100,
      datasetId: "test-fixture-chat-v1",
      evaluatedAt: "2026-12-22",
      modelSnapshot: `test-${model.id}`,
    }));
    const result = calculateWorkload([
      makeLine({
        modelId: "openai-gpt-6-3-astra",
        requestsPerMonth: 5_000_000,
        quality: "good_enough",
      }),
    ], chatBenchmarkFixtures);
    expect(result.monthlySavings).toBeGreaterThan(1000);
    expect(result.verdict).toBe("high");
    expect(result.annualSavings).toBeCloseTo(result.monthlySavings * 12, 6);
  });
});

describe("input validation", () => {
  it("rejects shares outside 0 to 1 and negative volumes", () => {
    expect(() => calculateLine(makeLine({ prefixShare: 1.5 }))).toThrow(
      InvalidWorkloadError,
    );
    expect(() => calculateLine(makeLine({ batchableShare: -0.1 }))).toThrow(
      InvalidWorkloadError,
    );
    expect(() => calculateLine(makeLine({ requestsPerMonth: -1 }))).toThrow(
      InvalidWorkloadError,
    );
  });
});

describe("pricing data", () => {
  it("resolves internal IDs to exact provider API IDs", () => {
    expect(getApiModelId("anthropic-sonnet-5-6")).toBe("claude-sonnet-5-6");
    expect(getModelByApiId("groq", "openai/gpt-oss-120b").id)
      .toBe("groq-gpt-oss-120b");
    expect(() => getModelByApiId("openai", "anthropic-sonnet-5-6"))
      .toThrow(/Unknown API model id/);
  });

  it("has unique ids and prices that make sense", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(MODELS.map((m) => `${m.provider}:${m.apiModelId}`)).size).toBe(MODELS.length);
    for (const m of MODELS) {
      expect(m.standard.input).toBeGreaterThan(0);
      if (m.standard.cacheRead !== undefined) {
        expect(m.standard.cacheRead).toBeLessThanOrEqual(m.standard.input);
      }
      if (m.batch) {
        expect(m.batch.input).toBeLessThanOrEqual(m.standard.input);
        expect(m.batch.output).toBeLessThanOrEqual(m.standard.output);
      }
      expect(m.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(m.apiModelId.trim()).not.toBe("");
    }
  });
});
