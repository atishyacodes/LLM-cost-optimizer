import { z } from "zod";
import type { TaskType, QualityRequirement } from "../engine/types";
import type { Provider } from "../pricing/types";

const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const satisfies readonly TaskType[];

const QUALITY_REQUIREMENTS = [
  "frontier",
  "good_enough",
  "cheapest",
] as const satisfies readonly QualityRequirement[];

const PROVIDERS = [
  "anthropic",
  "openai",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const satisfies readonly Provider[];

export const intakeLineSchema = z.object({
  id: z.string().min(1).max(60),
  provider: z.enum(PROVIDERS),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().int().positive().max(1_000_000_000),
  inputTokens: z.number().int().positive().max(10_000_000),
  outputTokens: z.number().int().positive().max(10_000_000),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  prefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const intakeResultSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(10),
  inferred: z.record(z.string(), z.array(z.string())),
  assumptions: z.array(z.string()).max(10).default([]),
});

export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeResult = z.infer<typeof intakeResultSchema>;