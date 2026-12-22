import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { createNotification } from "../../../../../../lib/notifications/service";
import { withErrorHandler } from "../../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../../lib/validation/parse-body";
import { notifyFeedbackReply } from "../../../../../../lib/email/notify";

const replySchema = z.object({
  message: z.string().trim().min(1, "Reply is required.").max(4000, "Reply must be 4,000 characters or fewer."),
});

export const dynamic = "force-dynamic";

const _POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to reply." }, { status: 401 });

  const { id } = await params;
  const parsed = await parseBody(request, replySchema);
  if (!parsed.success) return parsed.response;
  const { message } = parsed.data;

  const feedback = await prisma.feedback.findUnique({ where: { id }, select: { id: true, clientId: true, user: { select: { email: true } }, client: { select: { businessName: true } } } });
  if (!feedback) return NextResponse.json({ error: "Feedback record not found." }, { status: 404 });

  const reply = await prisma.$transaction(async (transaction) => {
    const created = await transaction.feedbackReply.create({ data: { feedbackId: feedback.id, authorId: access.user.id, message } });
    await transaction.feedback.update({ where: { id: feedback.id }, data: { status: "REVIEWED" } });
    await transaction.auditLog.create({ data: { clientId: feedback.clientId, actorId: access.user.id, action: "PORTAL_FEEDBACK_REPLIED", entityType: "Feedback", entityId: feedback.id, after: { replyId: created.id } } });
    await createNotification({ clientId: feedback.clientId, type: "SYNC", title: "Feedback response received", body: "Your support team has responded to your feedback. Check the Feedback page for details.", dedupeKey: `feedback-reply:${created.id}` }, transaction);
    return created;
  });

  if (feedback.user.email) {
    void notifyFeedbackReply({
      recipientEmail: feedback.user.email,
      clientName: feedback.client.businessName,
    }).catch(() => undefined);
  }

  return NextResponse.json({ reply: { id: reply.id, message: reply.message, createdAt: reply.createdAt.toISOString() }, status: "REVIEWED" }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
