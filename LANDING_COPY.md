# Landing Copy

## Hero headline (≤10 words)
**See what your LLM bill should be.**

## Subheadline (≤25 words)
**Model your workload in plain English and see which cheaper models, caching, and batch pricing cut your monthly spend.**

## Primary CTA
**Calculate my savings** → (secondary: *Email me the report*)

## Social proof (mocked — labelled as mocked)
> *Mocked example for layout — replace with real quotes after launch.*
> "We found $2,400/month in savings in under two minutes." — **A.M., Engineering Lead, seed-stage SaaS**
> "Finally a tool that shows the math instead of a vague 'switch models' pitch." — **R.K., Founder-CTO, 25-person startup**
> "The public report link made it easy to convince our CFO." — **S.P., Head of Platform**

## FAQ (5 real questions)

**1. Is my data stored?**
When you enter an email to save a report, we store your email, optional company/role/spend band, the report ID, and your workload lines (model, volumes, settings) in Supabase. The public report URL strips your email and company — it only shows models, volumes, and savings. If you don't submit the email form, nothing is saved to our database (workload state stays in your browser's localStorage).

**2. How accurate is this?**
Prices come from official provider pricing pages, listed with URLs and checked dates in `PRICING_SOURCES.md`. The math is deterministic code, not an LLM. Accuracy depends on your inputs: requests/month, average tokens, prefix share, and batch-eligible share. If you don't know token counts, the plain-English intake marks estimated fields as inferred so you can correct them before trusting the result.

**3. Do you guarantee these savings?**
No. This is a scenario estimate, not a provider invoice or a guaranteed saving. Real savings depend on your actual traffic mix, quality validation on your prompts, and whether you can move traffic to batch/cached paths.

**4. Why do some workloads show no cheaper model?**
The engine only recommends a downgrade if the candidate model passes a task-specific quality threshold in `MODEL_TIERS.md`. If no benchmarked model passes your quality requirement (for example "must stay frontier"), it keeps your current model and says so rather than inventing savings.

**5. What happens if the AI intake fails?**
The plain-English box uses an LLM to extract workload fields, validated against a schema. If the call fails, times out, returns invalid JSON, or hits our daily $5 spend cap, the tool falls back to the manual form with a clear message. Cost calculation never depends on the LLM.
