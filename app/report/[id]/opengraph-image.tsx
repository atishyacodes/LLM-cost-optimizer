import { ImageResponse } from "next/og";
import { getPublicReport } from "@/lib/leads/store";
import { calculateWorkload } from "@/lib/engine";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function money(v: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(v) ? v : 0);
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);
  const savings =
    report && report.lines.length > 0
      ? calculateWorkload(report.lines).monthlySavings
      : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0b0f14",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, color: "#94a3b8" }}>
          METERLINE / LLM COST REPORT
        </div>
        <div style={{ fontSize: 96, fontWeight: 700, marginTop: 24 }}>
          {money(savings)}/mo
        </div>
        <div style={{ fontSize: 40, marginTop: 12, color: "#cbd5e1" }}>
          potential LLM API savings
        </div>
        <div style={{ fontSize: 28, marginTop: 48, color: "#64748b" }}>
          llm-cost-optimizer-rose.vercel.app
        </div>
      </div>
    ),
    size
  );
}