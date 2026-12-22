import { sendEmail } from "./send";
import { reportPublishedEmail } from "./templates/report-published";
import { feedbackReplyEmail } from "./templates/feedback-reply";
import { accountLockedEmail } from "./templates/account-locked";
import { twoFactorChangeEmail } from "./templates/two-factor-change";

const PORTAL_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://portal.theairankers.com";

export async function notifyReportPublished(params: { recipientEmail: string; clientName: string; reportTitle: string; reportId: string }) {
  const portalUrl = `${PORTAL_BASE_URL}/portal/reports/${encodeURIComponent(params.reportId)}`;
  const { subject, html } = reportPublishedEmail({ clientName: params.clientName, reportTitle: params.reportTitle, portalUrl });
  return sendEmail(params.recipientEmail, subject, html);
}

export async function notifyFeedbackReply(params: { recipientEmail: string; clientName: string }) {
  const portalUrl = `${PORTAL_BASE_URL}/portal/feedback`;
  const { subject, html } = feedbackReplyEmail({ clientName: params.clientName, portalUrl });
  return sendEmail(params.recipientEmail, subject, html);
}

export async function notifyAccountLocked(params: { email: string; lockDurationMinutes: number }) {
  const { subject, html } = accountLockedEmail({ email: params.email, lockDurationMinutes: params.lockDurationMinutes });
  return sendEmail(params.email, subject, html);
}

export async function notifyTwoFactorChange(params: { email: string; action: "enabled" | "disabled" }) {
  const { subject, html } = twoFactorChangeEmail({ email: params.email, action: params.action });
  return sendEmail(params.email, subject, html);
}
