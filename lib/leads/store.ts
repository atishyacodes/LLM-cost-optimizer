import { createClient } from "@supabase/supabase-js";
import type { WorkloadLine } from "../engine/types";

function createServiceClient() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!rawUrl || !key) {
    throw new Error("Supabase environment variables are not configured.");
  }

  const parsed = new URL(rawUrl);
  if (parsed.pathname !== "/" && parsed.pathname !== "") {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL must be the Project URL only (got path "${parsed.pathname}").`
    );
  }

  return createClient(parsed.origin, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface LeadInput {
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  reportId: string;
  lines: WorkloadLine[];
}

export interface PublicReport {
  reportId: string;
  lines: WorkloadLine[];
  createdAt: string;
}

export async function saveLead(input: LeadInput) {
  const supabase = createServiceClient();
  const { error } = await supabase.from("leads").insert({
    email: input.email,
    company: input.company ?? null,
    role: input.role ?? null,
    spend_band: input.spendBand ?? null,
    report_id: input.reportId,
    lines: input.lines,
  });
  if (error) throw new Error(`saveLead failed: ${error.message}`);
}

export async function getPublicReport(reportId: string): Promise<PublicReport | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leads")
    .select("report_id, created_at, lines")
    .eq("report_id", reportId)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  return {
    reportId: data.report_id as string,
    lines: Array.isArray(data.lines) ? (data.lines as WorkloadLine[]) : [],
    createdAt: data.created_at as string,
  };
}