import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requirePortalAccess, isAdminRole } from "../../../lib/auth/access";
import { createClientTask, listClientTasks } from "../../../lib/tasks";
import { withErrorHandler } from "../../../lib/monitoring/api-handler";
import { parseBody } from "../../../lib/validation/parse-body";

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required.").max(160, "Task title must be 160 characters or fewer."),
  description: z.string().trim().max(2000, "Task context must be 2,000 characters or fewer.").optional().default(""),
  category: z.string().trim().max(80, "Task category must be 80 characters or fewer.").optional().default(""),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional().default("NORMAL"),
  dueDate: z.string().optional(),
  clientId: z.string().optional(),
  assigneeId: z.string().optional(),
});

const _GET = async () => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Client authentication is required to view tasks." }, { status: 401 });
  }

  const clientId = access.user.clientId;
  if (!clientId) return NextResponse.json({ tasks: [] });
  const tasks = await listClientTasks(clientId);
  return NextResponse.json({ tasks });
};
export const GET = withErrorHandler(_GET);

const _POST = async (request: Request) => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Client authentication is required to create a task." }, { status: 401 });
  }

  const parsed = await parseBody(request, createTaskSchema);
  if (!parsed.success) return parsed.response;
  const { title, priority } = parsed.data;
  const dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
  if (parsed.data.dueDate && (!dueDate || Number.isNaN(dueDate.getTime()))) return NextResponse.json({ error: "Choose a valid requested due date." }, { status: 400 });

  const currentUser = access.user;
  const clientId = isAdminRole(currentUser.role) && parsed.data.clientId ? parsed.data.clientId : currentUser.clientId;
  if (!clientId) return NextResponse.json({ error: "A client workspace is required." }, { status: 400 });
  if (parsed.data.assigneeId && !isAdminRole(currentUser.role)) return NextResponse.json({ error: "Only agency users can assign a task directly." }, { status: 403 });
  const assigneeId = parsed.data.assigneeId?.trim() || null;
  if (assigneeId) {
    const assignee = await prisma.user.findUnique({ where: { id: assigneeId }, select: { clientId: true, role: true, status: true } });
    const allowed = Boolean(assignee && assignee.status === "ACTIVE" && (isAdminRole(assignee.role) || assignee.clientId === clientId));
    if (!allowed) return NextResponse.json({ error: "The assignee is not active in this client workspace." }, { status: 400 });
  }
  const recentTasks = await prisma.task.count({ where: { requesterId: currentUser.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentTasks >= 10) return NextResponse.json({ error: "Please wait before creating more task requests." }, { status: 429, headers: { "Retry-After": "60" } });

  const task = await createClientTask({ clientId, title, description: parsed.data.description || null, category: parsed.data.category || "Client request", priority, dueDate, assigneeId, requesterId: currentUser.id });
  if (!task) return NextResponse.json({ error: "The task was not created." }, { status: 500 });
  return NextResponse.json({ task }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
