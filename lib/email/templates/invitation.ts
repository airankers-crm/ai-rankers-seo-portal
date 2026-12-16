function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function invitationEmail(params: { clientName: string; inviteUrl: string; expiresAt: Date }): { subject: string; html: string } {
  const clientName = escapeHtml(params.clientName);
  const expiresFormatted = params.expiresAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return {
    subject: `You're invited to your ${clientName} SEO dashboard`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:40px 20px">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08)">
  <tr><td style="background:#0f1b3d;padding:32px 40px;text-align:center">
    <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:0.5px">THE AI RANKERS</span>
  </td></tr>
  <tr><td style="padding:40px">
    <h1 style="margin:0 0 8px;font-size:22px;color:#0f1b3d">You're invited</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.6">
      Your SEO dashboard for <strong>${clientName}</strong> is ready. View your performance reports, track keyword rankings, and monitor your online visibility.
    </p>
    <table cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr><td>
      <a href="${escapeHtml(params.inviteUrl)}" style="display:inline-block;background:#148f83;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px">
        Open your dashboard
      </a>
    </td></tr></table>
    <p style="margin:0 0 8px;font-size:13px;color:#9aa3b1">This invitation expires on ${expiresFormatted}.</p>
    <p style="margin:0;font-size:13px;color:#9aa3b1">If you didn't expect this email, you can safely ignore it.</p>
  </td></tr>
  <tr><td style="background:#f8f9fa;padding:24px 40px;text-align:center;border-top:1px solid #eef0f4">
    <p style="margin:0;font-size:12px;color:#9aa3b1">&copy; ${new Date().getFullYear()} The AI Rankers &middot; SEO Performance Agency</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`.trim(),
  };
}
