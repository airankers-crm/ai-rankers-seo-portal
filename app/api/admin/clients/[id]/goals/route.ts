import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "@/lib/auth/access";
import { evaluateGoalAchievements } from "@/lib/notifications/service";
import { parseBody } from "@/lib/validation/parse-body";

export const dynamic = "force-dynamic";

const conditions = ["GREATER_THAN_OR_EQUAL", "LESS_THAN_OR_EQUAL", "EQUALS"] as const;

const createGoalSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required.").max(120, "Goal name must be 120 characters or fewer."),
  description: z.string().trim().optional().default(""),
  metricId: z.string().optional().default(""),
  condition: z.enum(conditions, { message: "Choose a valid goal condition." }),
  target: z.union([z.number(), z.string()]).refine((v) => Number.isFinite(Number(v)), { message: "Goal target must be a valid number." }),
  startDate: z.string().min(1, "Start date is required."),
  endDate: z.string().min(1, "End date is required."),
  isVisible: z.boolean().optional().default(true),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to create goals." }, { status: 401 });

  const { id: clientId } = await params;
  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client workspace not found." }, { status: 404 });

  const parsed = await parseBody(request, createGoalSchema);
  if (!parsed.success) return parsed.response;
  const { name, description, metricId, condition, isVisible } = parsed.data;
  const target = Number(parsed.data.target);
  const startDate = new Date(parsed.data.startDate);
  const endDate = new Date(parsed.data.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) return NextResponse.json({ error: "Goal dates must be valid and the end date must be on or after the start date." }, { status: 400 });

  if (metricId) {
    const metric = await prisma.metric.findFirst({ where: { id: metricId, clientId }, select: { id: true } });
    if (!metric) return NextResponse.json({ error: "Selected metric does not belong to this client." }, { status: 400 });
  }

  const goal = await prisma.goal.create({
    data: {
      clientId,
      createdById: access.user.id,
      metricId: metricId || null,
      name,
      description: description || null,
      condition,
      target: new Prisma.Decimal(target),
      startDate,
      endDate,
      isVisible,
    },
    include: { metric: { select: { id: true, name: true, valueFormat: true } } },
  });

  await prisma.auditLog.create({ data: { clientId, actorId: access.user.id, action: "GOAL_CREATED", entityType: "Goal", entityId: goal.id, after: { name: goal.name, metricId: goal.metricId, target: goal.target.toString(), startDate: goal.startDate.toISOString(), endDate: goal.endDate.toISOString(), isVisible: goal.isVisible } } });
  try {
    await evaluateGoalAchievements(clientId);
  } catch (error) {
    console.error("Goal achievement evaluation failed after goal creation.", { clientId, goalId: goal.id, error });
  }
  return NextResponse.json({ goal: { ...goal, target: goal.target.toString() } }, { status: 201 });
}
