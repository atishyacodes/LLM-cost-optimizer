import { NextResponse } from "next/server";
import { z } from "zod";
import { saveLead } from "@/lib/leads/store";
import { sendReportEmail } from "@/lib/email/send-report";
import { WorkloadLine } from "@/lib/engine/types";

export const maxDuration = 30;

const leadSchema = z.object({
  email: z.string().email().max(254),
  company: z.string().max(120).optional(),
  role: z.string().max(80).optional(),
  spendBand: z.string().max(40).optional(),
  reportId: z.string().min(1).max(80),
  lines: z.array(z.unknown()).optional().default([]),
});

const buckets = new Map<string, number[]>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX = 20;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (buckets.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX) {
    buckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  buckets.set(ip, recent);
  return false;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad_request" }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reason: "invalid_input", detail: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  try {
    await saveLead({
      email: parsed.data.email,
      company: parsed.data.company,
      role: parsed.data.role,
      spendBand: parsed.data.spendBand,
      reportId: parsed.data.reportId,
      lines: parsed.data.lines as WorkloadLine[],
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        reason: "storage_error",
        detail: err instanceof Error ? err.message : "Unknown storage error",
      },
      { status: 500 }
    );
  }

  try {
    await sendReportEmail(parsed.data.email, parsed.data.reportId);
  } catch {
    // Do not fail the lead if email fails.
  }

  return NextResponse.json({ ok: true, reportId: parsed.data.reportId });
}