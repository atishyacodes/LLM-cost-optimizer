# Prompts

## Plain-English Intake Prompt

Full system prompt: `lib/intake/prompt.ts` (`buildIntakeSystemPrompt`).

### Why It Is Written This Way
- **JSON only, no prose**: `/api/intake` parses with `parseIntake`, which calls `JSON.parse` and returns `not_json` on failure so the UI falls back to the manual form. Asking for JSON only avoids free-text failures up front.
- **Model catalogue injected from `lib/pricing/models.ts`**: the LLM only picks a `modelId` it has seen; `parseIntake` cross-checks every `modelId` against `MODELS` and rejects unknown IDs (`unknown_model`).
- **`inferred` map**: the brief requires marking values the LLM guessed; the prompt instructs it to list guessed field names per line so the UI can badge them.
- **"40k chats = requestsPerMonth"**: early prompt let the model confuse volume with token count; fixed by explicit mapping.
- **`temperature: 0`, `max_tokens: 1500`**: deterministic output and bounded call cost.

### What Didn't Work
- Asking for free-text output and parsing with regex — ambiguous and brittle; replaced with JSON mode.
- Leaving the model catalogue out of the prompt — model invented IDs like `gpt-4-turbo-class`; fixed by injecting catalogue and validating against registry.
- Shorter prompt without the "two jobs → two lines" rule — collapsed two workloads into one line with wrong volume.

### Output Schema
Defined in `lib/intake/schema.ts` (`intakeResultSchema`), validated with Zod. Failures return `{ ok: false, reason: "schema_invalid" | "not_json" | "unknown_model", detail }` and the UI falls back to the manual form.
