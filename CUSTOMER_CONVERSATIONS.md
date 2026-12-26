# Customer Conversations

## Conversation 1 — Fellow Engineer at EY (Enterprise LLM Integration)

- **Role:** Engineer working on LLM API integrations
- **Company stage:** Enterprise / Big 4 (EY)
- **Approximate monthly LLM spend:** ~$1,600/month (≈100,000 OpenAI requests/month: ~$750 on Mini 3.0, ~$750 on Neon 4.0, ~$100 on Sonnet 5.6)
- **Date:** 2026-12-26

**Notes by question**

1. **Role / company size:** Working as an engineer at EY; the team uses LLMs across multiple internal workflows.
2. **What LLMs are used for:** Knowledge extraction, classification, and writing code — each handled by a different model.
3. **Models and selection:** Uses aggregators (Microsoft) and OpenAI (~1 lakh requests/month). Uses Mini 3.0, Neon 4.0, and Sonnet 5.6, matched to different use cases rather than one model for everything.
4. **Monthly cost:** Around $750 on Mini 3.0, $750 on Neon 4.0, and $100 on Sonnet 5.6 (approximately $1,600/month total).
5. **Tracking requests / tokens:** Yes, they track request volume and usage.
6. **Thought about switching models:** Yes — they evaluate alternatives based on accuracy, specifically the data quality and classification output the model provides.
7. **Prompt caching / batch processing:** Yes, they have tried it and it went fine.
8. **What would make them nervous about moving to a cheaper model:** Only if the output is not at a viable cost/quality level. They will switch if the cheaper model provides all the earlier given features.
9. **What they would need to see before believing a 40% saving:** They care about the approach and quality — *"quality matters more than the product"* — and want evidence that features and output quality are preserved.
10. **Would they leave email or book a call:** Yes.

**Direct quotes**
> "Different models for different use cases: 1) knowledge extraction, 2) classification, 3) writing code."
> "Yes, based on accuracy — the data quality and classification it was providing."
> "If the output that the model is giving is a viable cost then no issue switching, provided that the model provides all the earlier given features."
> "What approach it is giving — quality matters more than the product."

**Most surprising thing they said:** Even when evaluating cheaper models, they prioritize output quality and feature parity over cost. They explicitly said quality matters more than the product itself, and they judge accuracy by the data quality and classification results before trusting a switch.

**What it changed in the product:** This reinforced benchmark-gating recommendations instead of sorting purely by price. A cheaper model is only recommended if it passes the task-specific quality threshold and matches required features; the results view also lists explicit trade-offs on every model option so quality is visible alongside cost.
