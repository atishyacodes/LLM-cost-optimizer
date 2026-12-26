"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/engine/types";

interface LeadCaptureFormProps {
  reportId: string;
  monthlySavings: number;
  lines: WorkloadLine[];
}

const SPEND_BANDS = [
  "Under $500/mo",
  "$500 – $2,000/mo",
  "$2,000 – $10,000/mo",
  "$10,000+/mo",
];

export default function LeadCaptureForm({
  reportId,
  monthlySavings,
  lines,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("submitting");
    setErrorMsg("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          reportId,
          lines,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        reason?: string;
        detail?: string;
      };

      if (!res.ok || !json.ok) {
        setErrorMsg(
          `Could not save (${json.reason ?? res.status}${
            json.detail ? `: ${json.detail}` : ""
          })`
        );
        setStatus("error");
        return;
      }

      setStatus("done");
    } catch {
      setErrorMsg("Network error. Please try again.");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <section className="panel workload-results-panel" style={{ marginTop: 16 }}>
        <div className="panel-heading">
          <div>
            <div className="eyebrow">SAVED</div>
            <h2>Report saved</h2>
          </div>
        </div>
        <p className="subtitle" style={{ marginTop: 8 }}>
          Check your inbox at <strong>{email}</strong> for the link to your report.
        </p>
        {monthlySavings >= 1000 && (
          <p style={{ marginTop: 12 }}>
            You&apos;re leaving <strong>${monthlySavings.toLocaleString()}/month</strong> on the table.
            Meterline can lock in committed-use capacity for teams at your scale.
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="panel workload-results-panel" style={{ marginTop: 16 }}>
      <div className="panel-heading">
        <div>
          <div className="eyebrow">SAVE YOUR REPORT</div>
          <h2>Email me this report</h2>
        </div>
        <span className="status-pill"><span /> NO SPAM</span>
      </div>
      <p className="subtitle" style={{ marginTop: 8 }}>
        We&apos;ll email you the link. Your email and company are never shown on the
        public report.
      </p>
      <form onSubmit={handleSubmit} style={{ marginTop: 16, display: "grid", gap: 12 }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span>Work email *</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span>Company (optional)</span>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Inc."
            />
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            <span>Role (optional)</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Engineering Lead"
            />
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            <span>Monthly LLM spend</span>
            <select value={spendBand} onChange={(e) => setSpendBand(e.target.value)}>
              <option value="">Select...</option>
              {SPEND_BANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
        {status === "error" && <p style={{ color: "crimson" }}>{errorMsg}</p>}
        <div>
          <button type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? "Saving..." : "Save & email report"}
          </button>
        </div>
      </form>
    </section>
  );
}