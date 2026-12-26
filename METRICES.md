# Metrics

## North Star metric
**Completed high-savings reports per week** — reports where the user completes the workload form/results view and the engine finds meaningful savings (> $500/month). This is the right North Star because the tool is a lead-generation asset for Meterline: a completed report with real savings is the moment a team is qualified to talk to Meterline, and it's the event that drives both public sharing and sales follow-up.

## 3 input metrics that drive it
1. **Report completion rate** (visitors who reach the results view / total visitors) — measures whether the input form and plain-English intake are easy enough to finish.
2. **Intake success rate** (LLM intake responses that pass schema validation / total intake attempts) — measures prompt and fallback quality; if this drops, users hit the manual form more.
3. **Public report share/open rate** (public `/report/[id]` opens / emails saved) — measures the growth loop; if people open shared links, the OG image and link preview are working.

## What I'd instrument first
- Funnel events: `page_view` → `intake_submitted` → `intake_success`/`intake_fallback` → `results_viewed` → `lead_submitted` → `report_link_opened`.
- Savings distribution per report (so we know how many reports are >$1,000/month vs <$50/month).
- Rate-limit and spend-cap hits on `/api/intake` (so we know if the $5/day cap is blocking real users).

## What number would make you change direction
If **fewer than 20% of completed reports show >$500/month savings**, the tool is mostly showing "you're already efficient" to users who aren't Meterline's target buyer. That would mean either the form defaults are wrong (too-small workloads), or we need to target larger teams earlier and add a "usage import" flow instead of manual entry.
