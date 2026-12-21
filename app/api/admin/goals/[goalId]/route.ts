import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "@/lib/auth/access";
import { withErrorHandler } from "@/lib/monitoring/api-handler";
import { parseBody } from "@/lib/validation/parse-body";

export const dynamic = "force-dynamic";

const validStatuses = ["ACTIVE", "ACHIEVED", "PAUSED", "ARCHIVED"] as const;

const updateGoalStatusSchema = z.object({
  status: z.string().trim().toUpperCase().refine((v) => (validStatuses as readonly string[]).includes(v), { message: "Status must be one of: Active, Achieved, Paused, Archived." }),
});

const _PATCH = async (request: Request, { params }: { params: Promise<{ goalId: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });

  const { goalId } = await params;
  const goal = await prisma.goal.findUnique({ where: { id: goalId }, select: { id: true, clientId: true, status: true } });
  if (!goal) return NextResponse.json({ error: "Goal not found." }, { status: 404 });

  if (!access.user.allClients) {
    const assignment = await prisma.clientAdmin.findFirst({ where: { userId: access.user.id, clientId: goal.clientId } });
    if (!assignment) return NextResponse.json({ error: "You do not have access to this client's goals." }, { status: 403 });
  }

  const parsed = await parseBody(request, updateGoalStatusSchema);
  if (!parsed.success) return parsed.response;
  const newStatus = parsed.data.status;

  const updated = await prisma.goal.update({
    where: { id: goalId },
    data: { status: newStatus as (typeof validStatuses)[number] },
    include: { client: { select: { businessName: true } }, metric: { select: { name: true } } },
  });

  await prisma.auditLog.create({
    data: { clientId: goal.clientId, actorId: access.user.id, action: "GOAL_STATUS_CHANGED", entityType: "Goal", entityId: goalId, before: { status: goal.status }, after: { status: newStatus } },
  });

  return NextResponse.json({ goal: { ...updated, target: updated.target.toString() } });
};
export const PATCH = withErrorHandler(_PATCH);
