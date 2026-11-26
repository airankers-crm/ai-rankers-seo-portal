import { prisma } from "@ai-rankers/db";
import { revalidateClientPortal } from "./portal-cache";

export type PublishInput = {
  clientId: string;
  actorId: string;
  label?: string;
};

export type PublishResult = {
  versionId: string;
  version: number;
  draftCount: number;
};

export async function getDraftSummary(clientId: string) {
  const [draftSections, draftMetrics] = await Promise.all([
    prisma.section.count({ where: { clientId, isDraft: true } }),
    prisma.metric.count({ where: { clientId, isDraft: true } }),
  ]);
  return { draftSections, draftMetrics, total: draftSections + draftMetrics };
}

export async function publishDashboard(
  input: PublishInput,
): Promise<PublishResult> {
  const { clientId, actorId, label } = input;

  return prisma.$transaction(async (tx) => {
    const sections = await tx.section.findMany({
      where: { clientId },
      include: {
        metrics: {
          include: {
            values: { orderBy: { periodStart: "desc" }, take: 12 },
          },
        },
      },
      orderBy: { position: "asc" },
    });

    const snapshot = {
      sections: sections.map((s) => ({
        id: s.id,
        name: s.name,
        kind: s.kind,
        position: s.position,
        isVisible: s.isVisible,
        metrics: s.metrics.map((m) => ({
          id: m.id,
          key: m.key,
          name: m.name,
          description: m.description,
          displayType: m.displayType,
          valueFormat: m.valueFormat,
          source: m.source,
          aggregation: m.aggregation,
          defaultPeriod: m.defaultPeriod,
          targetValue: m.targetValue ? Number(m.targetValue) : null,
          unitLabel: m.unitLabel,
          higherIsBetter: m.higherIsBetter,
          position: m.position,
          isVisible: m.isVisible,
          values: m.values.map((v) => ({
            id: v.id,
            periodStart: v.periodStart.toISOString(),
            periodEnd: v.periodEnd.toISOString(),
            value: Number(v.value),
            source: v.source,
            isOverride: v.isOverride,
            dataOrigin: v.dataOrigin,
            note: v.note,
          })),
        })),
      })),
      publishedAt: new Date().toISOString(),
    };

    const latestVersion = await tx.dashboardVersion.findFirst({
      where: { clientId },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const nextVersion = (latestVersion?.version ?? 0) + 1;

    const isFirstPublish = nextVersion === 1;

    const version = await tx.dashboardVersion.create({
      data: {
        clientId,
        version: nextVersion,
        label: label || null,
        isBaseline: isFirstPublish,
        snapshot,
      },
    });

    const draftSections = await tx.section.updateMany({
      where: { clientId, isDraft: true },
      data: { isDraft: false },
    });

    const draftMetrics = await tx.metric.updateMany({
      where: { clientId, isDraft: true },
      data: { isDraft: false },
    });

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_PUBLISHED",
        entityType: "DashboardVersion",
        entityId: version.id,
        after: {
          version: nextVersion,
          label: version.label,
          draftSections: draftSections.count,
          draftMetrics: draftMetrics.count,
        },
      },
    });

    return {
      versionId: version.id,
      version: nextVersion,
      draftCount: draftSections.count + draftMetrics.count,
    };
  });
}

export async function listVersions(clientId: string) {
  return prisma.dashboardVersion.findMany({
    where: { clientId },
    select: {
      id: true,
      version: true,
      label: true,
      isBaseline: true,
      publishedAt: true,
    },
    orderBy: { version: "desc" },
  });
}

export async function setBaseline(
  clientId: string,
  versionId: string,
  actorId: string,
) {
  return prisma.$transaction(async (tx) => {
    await tx.dashboardVersion.updateMany({
      where: { clientId, isBaseline: true },
      data: { isBaseline: false },
    });

    const updated = await tx.dashboardVersion.update({
      where: { id: versionId, clientId },
      data: { isBaseline: true },
    });

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "BASELINE_SET",
        entityType: "DashboardVersion",
        entityId: versionId,
        after: { version: updated.version },
      },
    });

    return updated;
  });
}

export function invalidatePortalCache(clientId: string) {
  revalidateClientPortal(clientId);
}
