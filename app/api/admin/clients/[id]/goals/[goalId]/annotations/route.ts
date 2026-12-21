import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "@/lib/auth/access";
import { createNotification } from "@/lib/notifications/service";
import { withErrorHandler } from "@/lib/monitoring/api-handler";
import { parseBody } from "@/lib/validation/parse-body";

const createAnnotationSchema = z.object({
  title: z.string().trim().min(1, "Milestone title is required.").max(140, "Milestone title must be 140 characters or fewer."),
  body: z.string().trim().optional().default(""),
  happenedAt: z.string().optional(),
  isVisible: z.boolean().optional().default(true),
});

export const dynamic = "force-dynamic";

const _POST = async (request: Request, { params }: { params: Promise<{ id: string; goalId: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to add milestones." }, { status: 401 });

  const { id: clientId, goalId } = await params;
  const goal = await prisma.goal.findFirst({ where: { id: goalId, clientId }, select: { id: true } });
  if (!goal) return NextResponse.json({ error: "Goal not found in this client workspace." }, { status: 404 });

  const parsed = await parseBody(request, createAnnotationSchema);
  if (!parsed.success) return parsed.response;
  const { title, body: annotationBody, isVisible } = parsed.data;
  const happenedAt = parsed.data.happenedAt ? new Date(parsed.data.happenedAt) : new Date();
  if (Number.isNaN(happenedAt.getTime())) return NextResponse.json({ error: "Milestone date must be valid." }, { status: 400 });

  const annotation = await prisma.goalAnnotation.create({ data: { goalId, createdById: access.user.id, title, body: annotationBody || null, happenedAt, isVisible } });
  await prisma.auditLog.create({ data: { clientId, actorId: access.user.id, action: "GOAL_ANNOTATION_CREATED", entityType: "GoalAnnotation", entityId: annotation.id, after: { goalId, title: annotation.title, happenedAt: annotation.happenedAt.toISOString(), isVisible: annotation.isVisible } } });
  if (annotation.isVisible) {
    await createNotification({ clientId, type: "MILESTONE", title: "New milestone", body: `A milestone was added to your goals: ${annotation.title}`, dedupeKey: `milestone:${annotation.id}` }).catch(() => {});
  }
  return NextResponse.json({ annotation }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
