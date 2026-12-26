export async function sendReportEmail(to: string, reportId: string) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    console.log(`[email skipped] would send report ${reportId} to ${to}`);
    return { skipped: true };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://llm-cost-optimizer-rose.vercel.app";
  const reportUrl = `${baseUrl}/report/${reportId}`;

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: {
        name: "Meterline",
        // MUST match the verified sender email in Brevo -> Settings -> Senders
        email: "atishyanarrates@gmail.com",
      },
      to: [{ email: to }],
      subject: "Your LLM Cost Optimization Report",
      htmlContent: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Your LLM Cost Report is ready</h2>
          <p>We saved your workload report. You can view and share the public version (your email and company name are stripped) at the link below:</p>
          <p><a href="${reportUrl}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;text-decoration:none;border-radius:6px;">View Public Report</a></p>
          <p style="color:#666;font-size:13px;">Or copy this URL: ${reportUrl}</p>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
          <p style="color:#666;font-size:12px;">Meterline — committed-use LLM capacity at a discount.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Brevo send failed (${res.status}): ${err}`);
  }

  return { skipped: false };
}