import { NextResponse } from "next/server";
import { buildIntakeSystemPrompt } from "@/lib/intake/prompt";
import { parseIntake } from "@/lib/intake/parse";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_INPUT_CHARS = 4_000;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 10;
const DAILY_SPEND_CAP_USD = 5;

// Per-instance in-memory state. On Vercel serverless this resets on cold
// starts, so it is a best-effort guard, not a global budget. The production
// choice is Upstash Redis; see BUILD_LOG.md for the trade-off.
const rateBuckets = new Map<string, number[]>();
let spentTodayUsd = 0;
let spendDay = new Date().toISOString().slice(0, 10);

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return false;
}

function rollSpendDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== spendDay) {
    spendDay = today;
    spentTodayUsd = 0;
  }
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, reason: "rate_limited" },
      { status: 429 },
    );
  }

  let body: { text?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reason: "bad_request" },
      { status: 400 },
    );
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json(
      { ok: false, reason: "empty_input" },
      { status: 400 },
    );
  }
  if (text.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { ok: false, reason: "too_long" },
      { status: 400 },
    );
  }

  rollSpendDay();
  if (spentTodayUsd >= DAILY_SPEND_CAP_USD) {
    return NextResponse.json(
      { ok: false, reason: "cap_reached" },
      { status: 429 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ ok: false, reason: "llm_error" });
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        max_tokens: 1_500,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildIntakeSystemPrompt() },
          { role: "user", content: text },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, reason: "llm_error" });
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { total_tokens?: number };
    };
    // Conservative cost estimate to enforce the cap: gpt-4o-mini is
    // ~$0.15/1M input and ~$0.60/1M output. Round up so the cap holds.
    const tokens = json.usage?.total_tokens ?? 2_000;
    spentTodayUsd += (tokens / 1_000_000) * 0.6;

    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ ok: false, reason: "llm_error" });
    }

    const parsed = parseIntake(content);
    if (!parsed.ok) {
      return NextResponse.json({
        ok: false,
        reason: parsed.reason,
        detail: parsed.detail,
      });
    }
    return NextResponse.json({ ok: true, data: parsed.data });
  } catch {
    return NextResponse.json({ ok: false, reason: "llm_error" });
  }
}