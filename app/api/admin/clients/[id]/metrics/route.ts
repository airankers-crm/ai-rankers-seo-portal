import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { withErrorHandler } from "../../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const displayTypes = ["NUMBER_CARD", "PERCENT_CARD", "LINE_CHART", "BAR_CHART", "AREA_CHART", "PROGRESS", "TABLE"] as const;
const valueFormats = ["INTEGER", "DECIMAL", "PERCENT", "CURRENCY", "DURATION_SECONDS", "RANK"] as const;
const sources = ["MANUAL", "GSC", "GA4", "GBP", "DATAFORSEO"] as const;

const createMetricSchema = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Metric key must use lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(1, "Metric name is required.").max(80, "Metric name must be 80 characters or fewer."),
  description: z.string().trim().optional().default(""),
  sectionId: z.string().trim().min(1, "A dashboard section is required."),
  displayType: z.enum(displayTypes, { message: "Invalid display type." }),
  valueFormat: z.enum(valueFormats, { message: "Invalid value format." }),
  source: z.enum(sources, { message: "Invalid metric source." }),
  higherIsBetter: z.boolean().optional().default(true),
  isVisible: z.boolean().optional().default(true),
  publish: z.boolean().optional().default(false),
});

const _POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to create a result metric." }, { status: 401 });
  }

  const { id: clientId } = await params;
  const parsed = await parseBody(request, createMetricSchema);
  if (!parsed.success) return parsed.response;
  const { key, name, description, sectionId, displayType, valueFormat, source, higherIsBetter, isVisible, publish } = parsed.data;

  const section = await prisma.section.findFirst({ where: { id: sectionId, clientId }, select: { id: true } });
  if (!section) return NextResponse.json({ error: "Dashboard section not found for this client." }, { status: 404 });

  const existing = await prisma.metric.findUnique({ where: { clientId_key: { clientId, key } }, select: { id: true } });
  if (existing) return NextResponse.json({ error: "A result metric with this key already exists." }, { status: 409 });

  const position = ((await prisma.metric.aggregate({ where: { clientId }, _max: { position: true } }))._max.position ?? -1) + 1;
  const metric = await prisma.metric.create({
    data: {
      clientId,
      sectionId,
      key,
      name,
      description: description || null,
      displayType,
      valueFormat,
      source,
      higherIsBetter,
      position,
      isVisible,
      isDraft: !publish,
    },
  });

  await prisma.auditLog.create({
    data: {
      clientId,
      actorId: access.user.id,
      action: "METRIC_RESULT_CREATED",
      entityType: "Metric",
      entityId: metric.id,
      after: { key: metric.key, name: metric.name, source: metric.source, isVisible: metric.isVisible, isDraft: metric.isDraft },
    },
  });

  return NextResponse.json({ metric: { id: metric.id, key: metric.key, name: metric.name, description: metric.description, sectionId: metric.sectionId, displayType: metric.displayType, valueFormat: metric.valueFormat, source: metric.source, higherIsBetter: metric.higherIsBetter, isVisible: metric.isVisible, isDraft: metric.isDraft, values: [] } }, { status: 201 });
};
export const POST = withErrorHandler(_POST);
