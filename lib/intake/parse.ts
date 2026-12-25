import { MODELS } from "../pricing/models";
import { intakeResultSchema, type IntakeResult } from "./schema";

export type ParseFailureReason =
  | "not_json"
  | "schema_invalid"
  | "unknown_model";

export type ParseOutcome =
  | { ok: true; data: IntakeResult }
  | { ok: false; reason: ParseFailureReason; detail: string };

export function parseIntake(raw: string): ParseOutcome {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      reason: "not_json",
      detail: "Model response was not valid JSON.",
    };
  }

  const parsed = intakeResultSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      reason: "schema_invalid",
      detail: issue
        ? `${issue.path.join(".") || "(root)"}: ${issue.message}`
        : "Schema validation failed.",
    };
  }

  // Cross-check every modelId against the pricing registry, and that the
  // provider matches. This is the guard against LLM-hallucinated model IDs.
  const byId = new Map(MODELS.map((m) => [m.id, m]));
  for (const line of parsed.data.lines) {
    const model = byId.get(line.modelId);
    if (!model) {
      return {
        ok: false,
        reason: "unknown_model",
        detail: `Unknown model id "${line.modelId}" on line "${line.id}". It is not in the pricing registry.`,
      };
    }
    if (model.provider !== line.provider) {
      return {
        ok: false,
        reason: "schema_invalid",
        detail: `Line "${line.id}" says provider "${line.provider}" but model "${line.modelId}" belongs to "${model.provider}".`,
      };
    }
  }

  return { ok: true, data: parsed.data };
}