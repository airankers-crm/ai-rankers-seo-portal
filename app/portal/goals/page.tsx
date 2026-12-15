import { prisma } from "@ai-rankers/db";
import { AppShell } from "../../../components/app-shell";
import { GoalHighlights, type PortalGoal } from "../../../components/goal-highlights";
import { requireScreenAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function PortalGoalsPage() {
  const access = await requireScreenAccess("goals");
  const clientId = access.user?.clientId ?? "__no_client__";

  const isDemo = access.preview;
  const client = isDemo ? null : await prisma.client.findUnique({
    where: { id: clientId },
    select: { businessName: true, brandMark: true, brandAccent: true, dataMode: true },
  });

  let goals: PortalGoal[];
  if (isDemo) {
    const { demoGoals } = await import("../../../lib/demo/portal-data");
    goals = demoGoals;
  } else {
    const goalRecords = client ? await prisma.goal.findMany({
      where: { clientId, isVisible: true, status: { in: ["ACTIVE", "ACHIEVED"] } },
      include: {
        metric: { include: { values: { where: { dataOrigin: client.dataMode }, orderBy: { periodStart: "desc" }, take: 1 } } },
        annotations: { where: { isVisible: true }, orderBy: { happenedAt: "desc" }, take: 10 },
      },
      orderBy: { endDate: "asc" },
    }) : [];

    goals = goalRecords.map((goal) => ({
      id: goal.id,
      name: goal.name,
      description: goal.description,
      target: Number(goal.target),
      current: goal.metric?.values[0] ? Number(goal.metric.values[0].value) : null,
      metricName: goal.metric?.name ?? null,
      valueFormat: goal.metric?.valueFormat ?? null,
      condition: goal.condition,
      status: goal.status,
      startDate: goal.startDate.toISOString(),
      endDate: goal.endDate.toISOString(),
      annotations: goal.annotations.map((a) => ({ id: a.id, title: a.title, body: a.body, happenedAt: a.happenedAt.toISOString() })),
    }));
  }

  const clientName = isDemo ? "Tony Roofing" : (client?.businessName ?? "Client workspace");

  return (
    <AppShell mode="portal" clientName={clientName} brandMark={client?.brandMark ?? undefined} brandAccent={client?.brandAccent ?? "#F26B38"} activeNav="Goals">
      <div className="content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Client portal / Goals</p>
            <h1>Goals &amp; milestones</h1>
            <p>Track the measurable targets and milestones set by your SEO team.</p>
          </div>
        </div>
        <GoalHighlights goals={goals} />
      </div>
    </AppShell>
  );
}
