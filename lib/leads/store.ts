import { createClient } from "@supabase/supabase-js";
import type { WorkloadLine } from "../engine/types";

function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are not configured.");
  return createClient(url, key, {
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
  });
  if (error) throw new Error(`saveLead failed: ${error.message}`);
}

export async function getPublicReport(reportId: string): Promise<PublicReport | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leads")
    .select("report_id, created_at")
    .eq("report_id", reportId)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return {
    reportId: data.report_id,
    lines: [], // Public report reads directly from serialized workload lines when generated
    createdAt: data.created_at,
  };
}