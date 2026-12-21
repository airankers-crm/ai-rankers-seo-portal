import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../../../lib/auth/access";
import { evaluateGoalAchievements } from "../../../../../../../lib/notifications/service";
import { revalidateClientPortal } from "../../../../../../../lib/portal-cache";
import { parseBody } from "../../../../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const updateMetricSchema = z.object({
  valueId: z.string().optional(),
  name: z.string().trim().min(1, "Metric name is required.").max(80, "Metric name must be 80 characters or fewer."),
  description: z.string().trim().optional().default(""),
  value: z.union([z.number(), z.string()]).refine((v) => Number.isFinite(Number(String(v).trim())), { message: "Enter a valid numeric result value." }),
  periodStart: z.string().optional(),
  periodEnd: z.string().optional(),
  note: z.string().trim().optional().default(""),
  isVisible: z.boolean().optional().default(true),
  publish: z.boolean().optional().default(false),
});

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function parseDateOnly(value: unknown, endOfDay = false) {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const date = new Date(`${raw}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function serializeMetric(metric: { id: string; key: string; name: string; description: string | null; sectionId: string; displayType: string; valueFormat: string; source: string; higherIsBetter: boolean; isVisible: boolean; isDraft: boolean; values: Array<{ id: string; periodStart: Date; periodEnd: Date; value: Prisma.Decimal; source: string; note: string | null; isOverride: boolean }> }) {
  return {
    id: metric.id,
    key: metric.key,
    name: metric.name,
    description: metric.description,
    sectionId: metric.sectionId,
    displayType: metric.displayType,
    valueFormat: metric.valueFormat,
    source: metric.source,
    higherIsBetter: metric.higherIsBetter,
    isVisible: metric.isVisible,
    isDraft: metric.isDraft,
    values: metric.values.map((value) => ({ id: value.id, periodStart: value.periodStart.toISOString(), periodEnd: value.periodEnd.toISOString(), value: value.value.toString(), source: value.source, note: value.note, isOverride: value.isOverride })),
  };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; metricId: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to update a result metric." }, { status: 401 });
  }

  const { id: clientId, metricId } = await params;
  const existing = await prisma.metric.findFirst({ where: { id: metricId, clientId }, include: { values: { orderBy: { periodStart: "desc" }, take: 6 } } });
  if (!existing) return NextResponse.json({ error: "Result metric not found for this client." }, { status: 404 });

  const parsed = await parseBody(request, updateMetricSchema);
  if (!parsed.success) return parsed.response;
  const { name, description, isVisible, publish, note } = parsed.data;
  const valueText = String(parsed.data.value).trim();

  const hasValueSelection = parsed.data.valueId !== undefined;
  const requestedValueId = parsed.data.valueId?.trim() || "";
  // The editor sends valueId=null when the admin chooses “New period”. That
  // must create/upsert a new row; an omitted valueId keeps the legacy
  // behavior of editing the latest row.
  const selectedValue = requestedValueId
    ? await prisma.metricValue.findFirst({ where: { id: requestedValueId, metricId } })
    : hasValueSelection ? null : existing.values[0];
  if (requestedValueId && !selectedValue) return NextResponse.json({ error: "Reporting period not found for this metric." }, { status: 404 });
  const fallbackStart = selectedValue?.periodStart ?? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const fallbackEnd = selectedValue?.periodEnd ?? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0, 23, 59, 59, 999));
  const periodStart = parseDateOnly(parsed.data.periodStart) ?? fallbackStart;
  const periodEnd = parseDateOnly(parsed.data.periodEnd, true) ?? fallbackEnd;
  if (periodEnd < periodStart) return NextResponse.json({ error: "The reporting end date must be on or after the start date." }, { status: 400 });

  const updated = await prisma.$transaction(async (transaction) => {
    const metric = await transaction.metric.update({
      where: { id: metricId },
      data: {
        name,
        description: description || null,
        isVisible,
        isDraft: !publish,
      },
    });
    const savedValue = selectedValue
      ? await transaction.metricValue.update({ where: { id: selectedValue.id }, data: { periodStart, periodEnd, value: new Prisma.Decimal(valueText), note: note || null, isOverride: true, dataOrigin: "MANAGED" } })
      : await transaction.metricValue.upsert({
          where: { metricId_periodStart_periodEnd_source_dataOrigin: { metricId, periodStart, periodEnd, source: existing.source, dataOrigin: "MANAGED" } },
          create: { metricId, periodStart, periodEnd, value: new Prisma.Decimal(valueText), source: existing.source, note: note || null, isOverride: true, dataOrigin: "MANAGED" },
          update: { value: new Prisma.Decimal(valueText), note: note || null, isOverride: true, dataOrigin: "MANAGED" },
        });
    await transaction.auditLog.create({
      data: {
        clientId,
        actorId: access.user!.id,
        action: "METRIC_RESULT_UPDATED",
        entityType: "Metric",
        entityId: metric.id,
        before: { name: existing.name, isVisible: existing.isVisible, isDraft: existing.isDraft, valueId: selectedValue?.id ?? null, previousValue: selectedValue?.value.toString() ?? null },
        after: { name: metric.name, isVisible: metric.isVisible, isDraft: metric.isDraft, valueId: savedValue.id, value: valueText, periodStart: periodStart.toISOString(), periodEnd: periodEnd.toISOString() },
      },
    });
    await transaction.client.update({ where: { id: clientId }, data: { dataMode: "MANAGED" } });
    return { metric: await transaction.metric.findUniqueOrThrow({ where: { id: metric.id }, include: { values: { orderBy: { periodStart: "desc" }, take: 6 } } }), savedValueId: savedValue.id };
  });

  try {
    await evaluateGoalAchievements(clientId);
  } catch (error) {
    console.error("Goal achievement evaluation failed after a metric update.", { clientId, error });
  }

  revalidateClientPortal(clientId);

  return NextResponse.json({ metric: serializeMetric(updated.metric), savedValueId: updated.savedValueId });
}
