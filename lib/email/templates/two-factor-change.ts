function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function twoFactorChangeEmail(params: { email: string; action: "enabled" | "disabled" }): { subject: string; html: string } {
  const email = escapeHtml(params.email);
  const actionLabel = params.action === "enabled" ? "enabled" : "disabled";
  const color = params.action === "enabled" ? "#148f83" : "#c53030";
  const bgColor = params.action === "enabled" ? "#f0fff4" : "#fff5f5";
  const borderColor = params.action === "enabled" ? "#c6f6d5" : "#fed7d7";
  const textColor = params.action === "enabled" ? "#22543d" : "#742a2a";

  return {
    subject: `Two-factor authentication ${actionLabel}`,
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
    <h1 style="margin:0 0 8px;font-size:22px;color:#0f1b3d">Security update</h1>
    <div style="background:${bgColor};border:1px solid ${borderColor};border-radius:8px;padding:16px 20px;margin:0 0 24px">
      <p style="margin:0;font-size:15px;color:${color};font-weight:700">Two-factor authentication has been ${actionLabel}</p>
      <p style="margin:4px 0 0;font-size:13px;color:${textColor};line-height:1.5">Account: ${email}</p>
    </div>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.6">
      ${params.action === "enabled"
        ? "Great choice! Your account is now protected with an additional layer of security. You'll need your authenticator app each time you sign in."
        : "Two-factor authentication has been removed from your account. We recommend re-enabling it to keep your account secure."}
    </p>
    <p style="margin:0 0 8px;font-size:13px;color:#9aa3b1">If you did not make this change, please secure your account immediately by changing your password and re-enabling 2FA.</p>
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
