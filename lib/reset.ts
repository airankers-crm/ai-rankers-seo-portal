import { prisma } from "@ai-rankers/db";
import { revalidateClientPortal } from "./portal-cache";

export type ResetMode =
  | "discard_drafts"
  | "rollback"
  | "reset_baseline"
  | "remove_overrides"
  | "reset_layout";

export type ResetInput = {
  clientId: string;
  actorId: string;
  mode: ResetMode;
  targetVersionId?: string;
};

export type ResetResult = {
  mode: ResetMode;
  affected: number;
};

export async function resetDashboard(
  input: ResetInput,
): Promise<ResetResult> {
  const { clientId, actorId, mode } = input;

  switch (mode) {
    case "discard_drafts":
      return discardDrafts(clientId, actorId);
    case "rollback":
      return rollbackToVersion(clientId, actorId, input.targetVersionId!);
    case "reset_baseline":
      return resetToBaseline(clientId, actorId);
    case "remove_overrides":
      return removeOverrides(clientId, actorId);
    case "reset_layout":
      return resetLayoutToTemplate(clientId, actorId);
  }
}

async function discardDrafts(
  clientId: string,
  actorId: string,
): Promise<ResetResult> {
  return prisma.$transaction(async (tx) => {
    const lastVersion = await tx.dashboardVersion.findFirst({
      where: { clientId },
      orderBy: { version: "desc" },
      select: { id: true, snapshot: true, version: true },
    });

    if (!lastVersion) {
      throw new ResetError("No published version exists to revert to.");
    }

    const snapshot = lastVersion.snapshot as SnapshotData;
    const affected = await restoreFromSnapshot(tx, clientId, snapshot);

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_RESET",
        entityType: "DashboardVersion",
        entityId: lastVersion.id,
        after: { mode: "discard_drafts", version: lastVersion.version },
      },
    });

    revalidateClientPortal(clientId);
    return { mode: "discard_drafts", affected };
  });
}

async function rollbackToVersion(
  clientId: string,
  actorId: string,
  versionId: string,
): Promise<ResetResult> {
  return prisma.$transaction(async (tx) => {
    const version = await tx.dashboardVersion.findUnique({
      where: { id: versionId, clientId },
      select: { id: true, snapshot: true, version: true },
    });

    if (!version) {
      throw new ResetError("Version not found.");
    }

    const snapshot = version.snapshot as SnapshotData;
    const affected = await restoreFromSnapshot(tx, clientId, snapshot);

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_RESET",
        entityType: "DashboardVersion",
        entityId: version.id,
        after: { mode: "rollback", version: version.version },
      },
    });

    revalidateClientPortal(clientId);
    return { mode: "rollback", affected };
  });
}

async function resetToBaseline(
  clientId: string,
  actorId: string,
): Promise<ResetResult> {
  return prisma.$transaction(async (tx) => {
    const baseline = await tx.dashboardVersion.findFirst({
      where: { clientId, isBaseline: true },
      select: { id: true, snapshot: true, version: true },
    });

    if (!baseline) {
      throw new ResetError(
        "No baseline version has been set. Mark a version as baseline first.",
      );
    }

    const snapshot = baseline.snapshot as SnapshotData;
    const affected = await restoreFromSnapshot(tx, clientId, snapshot);

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_RESET",
        entityType: "DashboardVersion",
        entityId: baseline.id,
        after: { mode: "reset_baseline", version: baseline.version },
      },
    });

    revalidateClientPortal(clientId);
    return { mode: "reset_baseline", affected };
  });
}

async function removeOverrides(
  clientId: string,
  actorId: string,
): Promise<ResetResult> {
  return prisma.$transaction(async (tx) => {
    const metrics = await tx.metric.findMany({
      where: { clientId },
      select: { id: true },
    });
    const metricIds = metrics.map((m) => m.id);

    const deleted = await tx.metricValue.deleteMany({
      where: { metricId: { in: metricIds }, isOverride: true },
    });

    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_RESET",
        entityType: "Client",
        entityId: clientId,
        after: { mode: "remove_overrides", deleted: deleted.count },
      },
    });

    revalidateClientPortal(clientId);
    return { mode: "remove_overrides", affected: deleted.count };
  });
}

async function resetLayoutToTemplate(
  clientId: string,
  actorId: string,
): Promise<ResetResult> {
  return prisma.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        clientId,
        actorId,
        action: "DASHBOARD_RESET",
        entityType: "Client",
        entityId: clientId,
        after: { mode: "reset_layout", note: "Template reset not yet implemented — requires MetricTemplate seed data." },
      },
    });

    return { mode: "reset_layout", affected: 0 };
  });
}

type SnapshotMetric = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  displayType: string;
  valueFormat: string;
  source: string;
  aggregation: string;
  defaultPeriod: string;
  targetValue: number | null;
  unitLabel: string | null;
  higherIsBetter: boolean;
  position: number;
  isVisible: boolean;
};

type SnapshotSection = {
  id: string;
  name: string;
  kind: string;
  position: number;
  isVisible: boolean;
  metrics: SnapshotMetric[];
};

type SnapshotData = {
  sections: SnapshotSection[];
};

async function restoreFromSnapshot(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  clientId: string,
  snapshot: SnapshotData,
): Promise<number> {
  let affected = 0;

  for (const section of snapshot.sections) {
    await tx.section.upsert({
      where: { id: section.id },
      update: {
        name: section.name,
        position: section.position,
        isVisible: section.isVisible,
        isDraft: true,
      },
      create: {
        id: section.id,
        clientId,
        name: section.name,
        kind: section.kind as "OVERVIEW" | "GBP" | "WEBSITE" | "CUSTOM",
        position: section.position,
        isVisible: section.isVisible,
        isDraft: true,
      },
    });
    affected++;

    for (const metric of section.metrics) {
      await tx.metric.upsert({
        where: { id: metric.id },
        update: {
          name: metric.name,
          description: metric.description,
          displayType: metric.displayType as never,
          valueFormat: metric.valueFormat as never,
          source: metric.source as never,
          aggregation: metric.aggregation as never,
          defaultPeriod: metric.defaultPeriod as never,
          targetValue: metric.targetValue,
          unitLabel: metric.unitLabel,
          higherIsBetter: metric.higherIsBetter,
          position: metric.position,
          isVisible: metric.isVisible,
          isDraft: true,
        },
        create: {
          id: metric.id,
          clientId,
          sectionId: section.id,
          key: metric.key,
          name: metric.name,
          description: metric.description,
          displayType: metric.displayType as never,
          valueFormat: metric.valueFormat as never,
          source: metric.source as never,
          aggregation: metric.aggregation as never,
          defaultPeriod: metric.defaultPeriod as never,
          targetValue: metric.targetValue,
          unitLabel: metric.unitLabel,
          higherIsBetter: metric.higherIsBetter,
          position: metric.position,
          isVisible: metric.isVisible,
          isDraft: true,
        },
      });
      affected++;
    }
  }

  return affected;
}

export class ResetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResetError";
  }
}
