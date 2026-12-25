import { describe, expect, it } from "vitest";
import { parseIntake } from "../lib/intake/parse";

const validPayload = {
  lines: [
    {
      id: "support-chat",
      provider: "openai",
      modelId: "openai-gpt-6-2-sol",
      requestsPerMonth: 40_000,
      inputTokens: 1_200,
      outputTokens: 350,
      task: "chat",
      quality: "good_enough",
      prefixShare: 0.6,
      batchableShare: 0.1,
    },
  ],
  inferred: { "support-chat": ["inputTokens", "outputTokens"] },
  assumptions: ["assumed 40k chats = 40k requests"],
};

describe("parseIntake", () => {
  it("accepts a valid payload and preserves inferred fields", () => {
    const out = parseIntake(JSON.stringify(validPayload));
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.data.lines).toHaveLength(1);
      expect(out.data.lines[0].modelId).toBe("openai-gpt-6-2-sol");
      expect(out.data.inferred["support-chat"]).toEqual([
        "inputTokens",
        "outputTokens",
      ]);
    }
  });

  it("rejects a response that is not JSON", () => {
    const out = parseIntake("Sorry, I cannot help with that.");
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.reason).toBe("not_json");
  });

  it("rejects JSON missing a required field and names the field", () => {
    const bad = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], requestsPerMonth: undefined }],
    };
    const out = parseIntake(JSON.stringify(bad));
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.reason).toBe("schema_invalid");
      expect(out.detail).toContain("requestsPerMonth");
    }
  });

  it("rejects a share outside 0..1", () => {
    const bad = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], prefixShare: 1.5 }],
    };
    const out = parseIntake(JSON.stringify(bad));
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.reason).toBe("schema_invalid");
  });

  it("rejects a model id that is not in the pricing registry", () => {
    const bad = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], modelId: "openai-gpt-999" }],
    };
    const out = parseIntake(JSON.stringify(bad));
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.reason).toBe("unknown_model");
      expect(out.detail).toContain("openai-gpt-999");
    }
  });

  it("rejects a provider that does not match the model", () => {
    const bad = {
      ...validPayload,
      lines: [
        {
          ...validPayload.lines[0],
          provider: "openai",
          modelId: "anthropic-sonnet-5-6",
        },
      ],
    };
    const out = parseIntake(JSON.stringify(bad));
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.reason).toBe("schema_invalid");
  });
});