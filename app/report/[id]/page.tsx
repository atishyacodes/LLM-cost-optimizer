import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicReport } from "@/lib/leads/store";
import { calculateWorkload } from "@/lib/engine";
import { getModel } from "@/lib/pricing/models";

export const instant = false;

function money(v: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: v < 100 ? 2 : 0,
  }).format(Number.isFinite(v) ? v : 0);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report || report.lines.length === 0) {
    return { title: "LLM cost report not found" };
  }
  const result = calculateWorkload(report.lines);
  const savings = Math.round(result.monthlySavings);
  const title = `This workload could save ${money(savings)}/month on LLM spend`;
  const description =
    "Free LLM API cost breakdown by Meterline — see where caching, batch pricing and model selection save money.";
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://llm-cost-optimizer-rose.vercel.app"}/report/${id}`;
  return {
    title,
    description,
    openGraph: { title, description, url, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report || report.lines.length === 0) notFound();

  const result = calculateWorkload(report.lines);

  return (
    <main className="report-page">
      <header className="report-header">
        <div className="eyebrow">METERLINE / PUBLIC REPORT</div>
        <h1>LLM cost breakdown</h1>
        <p>
          Current spend <strong>{money(result.stages.baseline)}/month</strong> · Optimised{" "}
          <strong>{money(result.stages.afterCommitted)}/month</strong>
        </p>
        <p className="report-savings">
          Potential savings: <strong>{money(result.monthlySavings)}/month</strong> (
          {money(result.annualSavings)}/year)
        </p>
      </header>
      <section className="panel workload-results-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">WORKLOADS</div>
            <h2>
              {report.lines.length} workload{report.lines.length > 1 ? "s" : ""}
            </h2>
          </div>
        </div>
        {report.lines.map((line, i) => {
          const lineResult = result.lines[i];
          const model = getModel(line.modelId);
          return (
            <article className="workload-result-row" key={line.id}>
              <div>
                <strong>Workload {i + 1}</strong>
                <span>{model.name}</span>
              </div>
              <div>
                <strong>{money(lineResult?.stages.baseline ?? 0)}</strong>
                <span>Current / month</span>
              </div>
              <div>
                <strong>{money(lineResult?.stages.afterCommitted ?? 0)}</strong>
                <span>Optimised / month</span>
              </div>
              <div>
                <strong className="saving-amount">
                  {money(lineResult?.totalSavings ?? 0)}
                </strong>
                <span>Savings</span>
              </div>
            </article>
          );
        })}
      </section>
      <footer className="footer-note">
        <span>meterline / COST INTELLIGENCE</span>
        <span>Public report — email and company are not shown.</span>
      </footer>
    </main>
  );
}