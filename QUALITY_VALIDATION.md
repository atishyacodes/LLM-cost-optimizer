# Quality validation (first implementation)

## Evidence model
`lib/engine/quality.ts` contains a typed benchmark registry and task/requirement
acceptance thresholds. The registry is intentionally empty. Meterline does not
claim benchmark results until representative evaluations are run.

Each record identifies the internal model ID, workload task, normalized score,
sample size, dataset ID/version, evaluation date and exact model snapshot.
Evidence is task-specific: a classification result is not reused for code,
RAG, summarisation, chat or agentic work.

## Recommendation gate
The existing tier map remains a provisional upper-bound guardrail. A model can
only be recommended as a substitution or routing target when its task-specific
record passes the configured threshold. Missing/invalid evidence is
`not_tested`; a below-threshold record is `failed`. Neither status is eligible.
The incumbent is retained as the cost baseline if no alternative is verified.

## Threshold policy
The initial 0–100 thresholds in `QUALITY_THRESHOLDS` are policy defaults, not
benchmark findings. They must be reviewed and frozen before running each
dataset. For production use, replace generic normalized scoring with the
workload's appropriate metric (for example F1, code test pass rate, grounded
answer accuracy or tool-task success) and record the normalization method.

## Current limitation
The in-code registry is a static starter, not a database or evaluation runner.
No benchmark records were supplied with this project ZIP, so all 21 catalog
models currently remain untested. The dashboard explicitly reports that no
unverified downgrade/routing is recommended.
