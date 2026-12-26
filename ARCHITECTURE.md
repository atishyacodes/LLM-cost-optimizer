# Architecture

## System Diagram

```mermaid
flowchart TD
    U[User browser] --> P[Next.js page / app/page.tsx]
    P -->|manual form| E[Cost engine lib/engine]
    P -->|plain-English text| API1[/api/intake]
    API1 -->|LLM JSON mode| O[OpenAI API]
    O --> V[parseIntake + Zod + pricing registry check]
    V --> P
    P -->|results visible| F[LeadCaptureForm]
    F --> API2[/api/leads]
    API2 --> S[(Supabase leads table)]
    API2 --> M[Resend email]
    M --> U
    U -->|public link| R[/report/[id]]
    R --> S
    R --> OG[opengraph-image dynamic PNG]
    E --> D[lib/pricing/models.ts pricing registry]
