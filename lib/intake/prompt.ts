import { MODELS } from "../pricing/models";

export function buildIntakeSystemPrompt(): string {
  const catalogue = MODELS.map(
    (m) => `- ${m.id} | provider=${m.provider} | ${m.name} | tier ${m.tier}`,
  ).join("\n");

  return `You convert a plain-English description of an LLM workload into a single JSON object. Return JSON only, no prose, no markdown fences.

The object must have exactly these top-level keys:
{
  "lines": [ ... one or more workload lines ... ],
  "inferred": { "<lineId>": ["fieldName", ...] },
  "assumptions": ["short note", ...]
}

Each line object must have exactly these keys:
- id: short kebab-case id, unique within the response (e.g. "support-chat")
- provider: one of anthropic, openai, google, mistral, deepseek, groq
- modelId: MUST be one of the model ids in the catalogue below. Never invent an id. If the user's description is approximate ("GPT-4-class"), pick the closest catalogue model and list "modelId" in inferred[<lineId>].
- requestsPerMonth: integer
- inputTokens: integer, average input tokens per request
- outputTokens: integer, average output tokens per request
- task: one of chat, classification, summarisation, code, rag, agentic
- quality: one of frontier, good_enough, cheapest
- prefixShare: number from 0 to 1, share of input tokens that is a repeated prefix (system prompt / shared context)
- batchableShare: number from 0 to 1, share of requests that can wait up to 24 hours

Rules:
- If the user did not state a value, choose a sensible default and list that field name in inferred[<lineId>]. Be honest: do not list fields the user stated explicitly.
- "40k chats a month" means requestsPerMonth = 40000 and nothing else. Do not silently treat it as token volume.
- "long system prompt" is not a number; set prefixShare to a reasonable value (0.5) and list "prefixShare" in inferred[<lineId>].
- If one sentence describes two jobs ("a support bot plus a nightly tagging job"), return two lines.
- assumptions is a short list of human-readable notes, e.g. "assumed 40k chats = 40k requests; assumed GPT-4-class = openai-gpt-6-2-sol".

Model catalogue (id | provider | name | quality tier):
${catalogue}`;
}