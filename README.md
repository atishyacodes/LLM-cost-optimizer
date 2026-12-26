<div align="center">

<!-- Animated Header Typing Effect -->
<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=32&duration=2800&pause=1000&color=10B981&center=true&vCenter=true&width=650&lines=Meterline+LLM+Cost+Optimizer;Cut+Your+LLM+API+Spend+by+Up+to+60%;Deterministic+Cost+Engine+%2B+AI+Intake" alt="Typing SVG" />

<br/>

<!-- Animated Tech Stack & Status Badges -->
[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Resend](https://img.shields.io/badge/Resend-Email-000000?style=for-the-badge&logo=resend&logoColor=white)](https://resend.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

<br/>

<!-- Animated Status / Live Link Badges -->
[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-llm--cost--optimizer--rose.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://llm-cost-optimizer-rose.vercel.app)
[![CI](https://img.shields.io/badge/CI-passing-4CAF50?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/atishyacodes/LLM-cost-optimizer/actions)
[![Tests](https://img.shields.io/badge/Tests-40_passing-3B82F6?style=for-the-badge&logo=vitest&logoColor=white)](https://github.com/atishyacodes/LLM-cost-optimizer/blob/main/TESTS.md)

</div>

---

## ✨ Overview

A free web tool that helps engineering teams and founders see where they are overspending on LLM APIs and which cheaper models, prompt caching, batch pricing, routing, and committed-use discounts could reduce their monthly bill.

Built as a product assignment for **Meterline** (fictional company) — **React, Next.js, TypeScript, Tailwind CSS, Supabase, Resend, Vercel**.

<p align="center">
  <a href="https://llm-cost-optimizer-rose.vercel.app"><strong>🌐 Live URL</strong></a> ·
  <a href="https://github.com/atishyacodes/LLM-cost-optimizer"><strong>📂 GitHub Repo</strong></a> ·
  <a href="https://llm-cost-optimizer-rose.vercel.app"><strong>▶️ Try Demo</strong></a>
</p>

---

## ⚡ What It Does

1. 🗣️ **Describe in plain English** (or fill the manual form): e.g. *"support bot on GPT-4-class, 40k chats/mo, long system prompt, nightly tagging job."*
2. 🤖 **AI Intake (`/api/intake`)**: LLM parses description into structured workload lines validated with Zod against our real pricing registry.
3. 🧮 **Deterministic Cost Engine (`lib/engine`)**: Pure TypeScript calculates baseline spend, then applies levers in order: **downgrade → routing → caching → batch → committed discount**. No double-counting.
4. 📊 **Results & Savings**: Headline monthly/annual savings, per-workload breakdown, lever contribution chart.
5. ✉️ **Lead Capture & Email**: Saves report to Supabase, sends transactional email via Resend with public link.
6. 🔗 **Public OG Report (`/report/[id]`)**: Strips email & company, generates dynamic Open Graph image showing savings figure.

---

## 📸 Screenshots & Demo

<div align="center">

| 🛠️ Workspace Form | 📈 Savings Breakdown | 🔗 Public OG Report |
| :---: | :---: | :---: |
| ![Workspace](public/screenshots/workspace.png) | ![Results](public/screenshots/results.png) | ![Report](public/screenshots/report.png) |

**🎬 Demo Video:** [Watch 60-second walkthrough](#) *(replace with your link)*

</div>

---

## 🚀 Quick Start

### Prerequisites
- Node.js `20.9+`
- npm
- Supabase project (lead storage + public report persistence)
- OpenAI API key (plain-English intake)
- Resend API key (report email)

### Local Setup
```bash
npm install
cp .env.example .env.local   # fill in variables below
npm run dev
