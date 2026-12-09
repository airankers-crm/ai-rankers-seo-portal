import { prisma } from "@ai-rankers/db";
import { AdminOperationsPage } from "../../../components/admin-operations";
import { requireAdminAccess } from "../../../lib/auth/access";

export default async function AdminGoalsPage() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return <AdminOperationsPage config={{ activeNav: "Goals & targets", title: "Goals & targets", description: "Align client outcomes with measurable targets, milestones, annotations, and an accountable owner.", sourceLabel: "Goal records", sourceDescription: "Goals are supported at the client workspace level. A unified agency goal queue will be populated as goal records are expanded across workspaces.", columns: [{ key: "goal", label: "Goal" }, { key: "client", label: "Client" }, { key: "metric", label: "Metric" }, { key: "target", label: "Target" }, { key: "condition", label: "Condition" }, { key: "timeline", label: "Timeline" }, { key: "status", label: "Status" }], filters: [{ key: "status", label: "Status", options: ["Active", "Achieved", "Paused", "Archived"] }], emptyTitle: "No agency-wide goal queue yet", emptyDescription: "Open a client workspace to manage its goals and milestones while the cross-client goal view is connected.", primaryAction: { label: "Open workspace overview", href: "/admin" } }} />;
  }

  const where: Record<string, unknown> = {};
  if (!access.user.allClients) {
    const assignments = await prisma.clientAdmin.findMany({ where: { userId: access.user.id }, select: { clientId: true } });
    where.clientId = { in: assignments.map((a) => a.clientId) };
  }

  const goals = await prisma.goal.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { client: { select: { businessName: true } }, metric: { select: { name: true, valueFormat: true } } },
  });

  const conditionLabels: Record<string, string> = { GREATER_THAN_OR_EQUAL: "≥", LESS_THAN_OR_EQUAL: "≤", EQUALS: "=" };

  const rows = goals.map((g) => ({
    id: g.id,
    goal: g.name,
    client: g.client.businessName,
    metric: g.metric?.name ?? "Manual",
    target: g.target.toString(),
    condition: conditionLabels[g.condition] ?? g.condition,
    timeline: `${g.startDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${g.endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`,
    status: g.status.charAt(0) + g.status.slice(1).toLowerCase(),
  }));

  return <AdminOperationsPage config={{ activeNav: "Goals & targets", title: "Goals & targets", description: "Align client outcomes with measurable targets, milestones, annotations, and an accountable owner.", sourceLabel: "Live goal records", sourceDescription: "Cross-client goals aggregated from all assigned workspaces.", columns: [{ key: "goal", label: "Goal" }, { key: "client", label: "Client" }, { key: "metric", label: "Metric" }, { key: "target", label: "Target" }, { key: "condition", label: "Condition" }, { key: "timeline", label: "Timeline" }, { key: "status", label: "Status" }], rows, filters: [{ key: "status", label: "Status", options: ["Active", "Achieved", "Paused", "Archived"] }], emptyTitle: "No goals created yet", emptyDescription: "Create goals within individual client workspaces. They will appear here once added.", primaryAction: { label: "Open workspace overview", href: "/admin" } }} />;
}
