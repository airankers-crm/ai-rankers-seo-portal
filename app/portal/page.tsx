import { PortalOverviewDashboard } from "../../components/portal-overview-dashboard";
import { prisma } from "@ai-rankers/db";
import type { DemoMetric, DemoReport } from "@ai-rankers/core";
import { requirePortalAccess } from "../../lib/auth/access";
import type { PortalGoal } from "../../components/goal-highlights";
import { unstable_cache } from "next/cache";
import { CsvImportPanel } from "../../components/csv-import-panel";
import { getWorkspaceSettings } from "../../lib/admin-settings";

export const dynamic = "force-dynamic";

function getCachedPortalData(clientId: string) {
  return unstable_cache(async () => {
    const clientSettings = await prisma.client.findUnique({ where: { id: clientId }, select: { dataMode: true } });
    if (!clientSettings) return null;
    const [metrics, reportRecords, goalRecords] = await Promise.all([
      prisma.metric.findMany({ where: { clientId, isVisible: true, isDraft: false }, include: { values: { where: { dataOrigin: clientSettings.dataMode }, orderBy: { periodStart: "desc" }, take: 6 } }, orderBy: { position: "asc" } }),
      prisma.report.findMany({ where: { clientId, isVisible: true }, orderBy: { createdAt: "desc" }, take: 3 }),
      prisma.goal.findMany({
        where: { clientId, isVisible: true, status: { in: ["ACTIVE", "ACHIEVED"] } },
        include: { metric: { include: { values: { where: { dataOrigin: clientSettings.dataMode }, orderBy: { periodStart: "desc" }, take: 1 } } }, annotations: { where: { isVisible: true }, orderBy: { happenedAt: "desc" }, take: 3 } },
        orderBy: { endDate: "asc" },
      }),
    ]);

    return {
      dataMode: clientSettings.dataMode,
      metrics: metrics.map((metric) => ({ key: metric.key, name: metric.name, source: metric.source, updatedAt: metric.updatedAt.toISOString(), values: metric.values.map((value) => ({ periodStart: value.periodStart.toISOString(), value: Number(value.value) })) })),
      reports: reportRecords.map((report) => ({ id: report.id, title: report.title, type: report.type, period: report.periodLabel })),
      goals: goalRecords.map((goal) => ({ id: goal.id, name: goal.name, description: goal.description, target: Number(goal.target), current: goal.metric?.values[0] ? Number(goal.metric.values[0].value) : null, metricName: goal.metric?.name ?? null, valueFormat: goal.metric?.valueFormat ?? null, condition: goal.condition, status: goal.status, startDate: goal.startDate.toISOString(), endDate: goal.endDate.toISOString(), annotations: goal.annotations.map((annotation) => ({ id: annotation.id, title: annotation.title, body: annotation.body, happenedAt: annotation.happenedAt.toISOString() })) })),
    };
  }, ["portal-overview-data", clientId], { revalidate: 60, tags: [`portal-overview:${clientId}`] })();
}

export default async function PortalPage() {
  const access = await requirePortalAccess();
  const workspaceSettings = await getWorkspaceSettings();
  const client = await prisma.client.findUnique({
    where: { id: access.user?.clientId ?? "__no_client__" },
    select: { id: true, businessName: true, brandMark: true, brandAccent: true },
  });

  if (!client) {
    if (access.preview) {
      const { demoGoals, demoReportsList, DEMO_CLIENT } = await import("../../lib/demo/portal-data");
      const { demoMetrics: coreDemoMetrics, demoReports: coreDemoReports } = await import("@ai-rankers/core");
      return <PortalOverviewDashboard databaseData={{ businessName: DEMO_CLIENT.name, brandMark: DEMO_CLIENT.mark, brandAccent: DEMO_CLIENT.accent, lastUpdated: "Nov 4, 2026", defaultReportingWindow: workspaceSettings.defaultReportingWindow, metrics: coreDemoMetrics as any, reports: coreDemoReports, goals: demoGoals, isDemo: true }} />;
    }
    return <PortalOverviewDashboard databaseData={{ businessName: "Client workspace", brandMark: "CL", brandAccent: "#F26B38", lastUpdated: "Not connected", defaultReportingWindow: workspaceSettings.defaultReportingWindow, metrics: {}, reports: [], goals: [] }} />;
  }

  const portalData = await getCachedPortalData(client.id);
  if (!portalData) return <PortalOverviewDashboard databaseData={{ businessName: client.businessName, brandMark: client.brandMark, brandAccent: client.brandAccent, lastUpdated: "Not connected", defaultReportingWindow: workspaceSettings.defaultReportingWindow, metrics: {}, reports: [], goals: [] }} />;
  const { metrics, reports: reportRecords, goals: goalRecords } = portalData;

  const metricByKey = new Map(metrics.map((metric) => [metric.key, metric]));
  const mapMetric = (key: string): DemoMetric | undefined => {
    const metric = metricByKey.get(key);
    if (!metric) return undefined;
    return { id: metric.key, label: metric.name, value: Number(metric.values[0]?.value ?? 0), source: metric.source, history: [...metric.values].reverse().map((value) => ({ label: new Date(value.periodStart).toLocaleString("en-US", { month: "short", timeZone: "UTC" }), value: Number(value.value) })) };
  };

  const organicTraffic = mapMetric("ga4-organic-sessions");
  const searchClicks = mapMetric("gsc-clicks");
  const impressions = mapMetric("gsc-impressions");
  const searchCtr = mapMetric("gsc-ctr");
  const averagePosition = mapMetric("gsc-position");
  const topTen = mapMetric("kw-top10");
  const calls = mapMetric("gbp-calls");
  const gbpViews = mapMetric("gbp-views");
  const gbpWebsiteClicks = mapMetric("gbp-website-clicks");
  const gbpDirections = mapMetric("gbp-directions");
  const gbpReviews = mapMetric("gbp-reviews");
  const reports: DemoReport[] = reportRecords.map((report) => ({ id: report.id, title: report.title, type: report.type, period: report.period }));
  const latestUpdatedAt = metrics.reduce((latest, metric) => new Date(metric.updatedAt) > latest ? new Date(metric.updatedAt) : latest, new Date(0)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const goals: PortalGoal[] = goalRecords;

  const isSuperAdmin = access.user?.role === "SUPER_ADMIN";

  return (
    <>
      <PortalOverviewDashboard databaseData={{ businessName: client.businessName, brandMark: client.brandMark, brandAccent: client.brandAccent, lastUpdated: latestUpdatedAt, defaultReportingWindow: workspaceSettings.defaultReportingWindow, metrics: { organicTraffic, searchClicks, impressions, searchCtr, averagePosition, topTen, calls, gbpViews, gbpWebsiteClicks, gbpDirections, gbpReviews }, reports, goals }} />
      {isSuperAdmin && <div className="content" style={{ marginTop: "1.5rem" }}><CsvImportPanel clientId={client.id} screen="overview" /></div>}
    </>
  );
}
