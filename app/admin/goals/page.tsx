import { prisma } from "@ai-rankers/db";
import { AppShell } from "../../../components/app-shell";
import { AdminGoalsManagement } from "../../../components/admin-goals-page";
import { requireAdminAccess } from "../../../lib/auth/access";
import { Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminGoalsPage() {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return (
      <AppShell mode="admin" activeNav="Goals">
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">CRM / Goals</p><h1>Goals &amp; targets</h1><p>Sign in to manage goals across all client workspaces.</p></div></div>
        </div>
      </AppShell>
    );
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
    include: {
      client: { select: { id: true, businessName: true, dataMode: true } },
      metric: { select: { name: true, valueFormat: true, values: { orderBy: { periodStart: "desc" }, take: 1 } } },
      annotations: { where: { isVisible: true }, orderBy: { happenedAt: "desc" }, take: 5 },
    },
  });

  const goalRows = goals.map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description,
    clientName: g.client.businessName,
    clientId: g.client.id,
    metricName: g.metric?.name ?? null,
    target: g.target.toString(),
    condition: g.condition,
    startDate: g.startDate.toISOString(),
    endDate: g.endDate.toISOString(),
    status: g.status,
    current: g.metric?.values[0] ? Number(g.metric.values[0].value) : null,
    valueFormat: g.metric?.valueFormat ?? null,
    annotations: g.annotations.map((a) => ({ id: a.id, title: a.title, body: a.body, happenedAt: a.happenedAt.toISOString() })),
  }));

  return (
    <AppShell mode="admin" activeNav="Goals">
      <div className="content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CRM / Goals</p>
            <h1>Goals &amp; targets</h1>
            <p>Cross-client goal tracking with progress, milestones, and status management.</p>
          </div>
          <div className="goals-heading-icon"><Target size={18} /></div>
        </div>
        <AdminGoalsManagement goals={goalRows} />
      </div>
    </AppShell>
  );
}
