function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function accountLockedEmail(params: { email: string; lockDurationMinutes: number }): { subject: string; html: string } {
  const email = escapeHtml(params.email);

  return {
    subject: "Your account has been temporarily locked",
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
    <h1 style="margin:0 0 8px;font-size:22px;color:#c53030">Account temporarily locked</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.6">
      We detected multiple failed login attempts for <strong>${email}</strong>. For your security, the account has been temporarily locked for <strong>${params.lockDurationMinutes} minutes</strong>.
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.6">
      If this was you, please wait and try again later. If you didn't attempt to log in, someone may be trying to access your account — consider changing your password.
    </p>
    <div style="background:#fff5f5;border:1px solid #fed7d7;border-radius:8px;padding:16px 20px;margin:0 0 24px">
      <p style="margin:0;font-size:14px;color:#c53030;font-weight:600">Security tip</p>
      <p style="margin:4px 0 0;font-size:13px;color:#742a2a;line-height:1.5">Enable two-factor authentication (2FA) in your dashboard settings for an extra layer of protection.</p>
    </div>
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
