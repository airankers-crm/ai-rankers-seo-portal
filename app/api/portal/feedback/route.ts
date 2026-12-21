import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requirePortalAccess } from "../../../../lib/auth/access";
import { createNotification } from "../../../../lib/notifications/service";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

const categories = new Set(["ISSUE", "QUESTION", "REQUEST", "PRAISE"]);

function normalizeContext(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return Object.fromEntries(Object.entries(value).slice(0, 10).map(([key, entry]) => [
    key.slice(0, 60),
    typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean" ? entry : null,
  ]));
}

const _POST = async (request: Request) => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Client authentication is required to send feedback." }, { status: 401 });

  const body = await request.json().catch(() => null) as { category?: string; message?: string; pagePath?: string; pageLabel?: string; context?: unknown } | null;
  const category = body?.category?.trim().toUpperCase();
  const message = body?.message?.trim();
  const pagePath = body?.pagePath?.trim();
  const pageLabel = body?.pageLabel?.trim();
  if (!category || !categories.has(category)) return NextResponse.json({ error: "Choose a feedback category." }, { status: 400 });
  if (!message || message.length > 2000) return NextResponse.json({ error: "Feedback must be between 1 and 2,000 characters." }, { status: 400 });
  if (!pagePath || pagePath.length > 200 || !pageLabel || pageLabel.length > 100) return NextResponse.json({ error: "A valid page context is required." }, { status: 400 });
  if (!access.user.clientId) return NextResponse.json({ error: "A client workspace is required." }, { status: 400 });
  const recentFeedback = await prisma.feedback.count({ where: { userId: access.user.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentFeedback >= 5) return NextResponse.json({ error: "Please wait before sending more feedback." }, { status: 429, headers: { "Retry-After": "60" } });

  const feedback = await prisma.$transaction(async (transaction) => {
    const created = await transaction.feedback.create({ data: { clientId: access.user.clientId as string, userId: access.user.id, category: category as "ISSUE" | "QUESTION" | "REQUEST" | "PRAISE", message, pagePath, pageLabel, context: normalizeContext(body?.context) ?? undefined } });
    await transaction.auditLog.create({ data: { clientId: access.user.clientId, actorId: access.user.id, action: "PORTAL_FEEDBACK_CREATED", entityType: "Feedback", entityId: created.id, after: { category, pagePath, pageLabel } } });
    const settings = await transaction.workspaceSettings.findFirst({ select: { notifyClientFeedback: true } });
    if (settings?.notifyClientFeedback !== false) {
      const admins = await transaction.user.findMany({ where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE", OR: [{ allClients: true }, { assignedClients: { some: { clientId: access.user.clientId as string } } }] }, select: { id: true } });
      for (const admin of admins) {
        await createNotification({ userId: admin.id, type: "SYNC", title: "New client feedback", body: `${access.user.name || "A client"} submitted ${category.toLowerCase()} feedback on ${pageLabel}.`, dedupeKey: `feedback:${created.id}:admin:${admin.id}` }, transaction);
      }
    }
    return created;
  });

  return NextResponse.json({ feedback: { id: feedback.id, status: feedback.status } }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
