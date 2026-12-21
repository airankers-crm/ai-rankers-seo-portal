import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const googleConfigSchema = z.object({
  clientId: z.string().trim().min(1, "clientId is required."),
  ga4PropertyId: z.string().trim().max(160).nullable().optional(),
  gscSiteUrl: z.string().trim().max(500).nullable().optional(),
  gbpAccountId: z.string().trim().max(200).nullable().optional(),
  gbpLocationId: z.string().trim().max(200).nullable().optional(),
  dailyApiLimit: z.number().min(100).max(100000).optional(),
  syncAllowedDays: z.array(z.number().int().min(0).max(6)).optional(),
  syncWindowStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  syncWindowEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

const _PATCH = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Super Admin authentication is required." }, { status: 401 });

  const parsed = await parseBody(request, googleConfigSchema);
  if (!parsed.success) return parsed.response;
  const { clientId, ga4PropertyId, gscSiteUrl, gbpAccountId, gbpLocationId, dailyApiLimit, syncAllowedDays, syncWindowStart, syncWindowEnd } = parsed.data;

  const values = {
    ...(ga4PropertyId !== undefined ? { ga4PropertyId: ga4PropertyId || null } : {}),
    ...(gscSiteUrl !== undefined ? { gscSiteUrl: gscSiteUrl || null } : {}),
    ...(gbpAccountId !== undefined ? { gbpAccountId: gbpAccountId || null } : {}),
    ...(gbpLocationId !== undefined ? { gbpLocationId: gbpLocationId || null } : {}),
    ...(dailyApiLimit !== undefined ? { dailyApiLimit: Math.round(dailyApiLimit) } : {}),
    ...(syncAllowedDays !== undefined ? { syncAllowedDays: syncAllowedDays.map(Math.round) } : {}),
    ...(syncWindowStart !== undefined ? { syncWindowStart } : {}),
    ...(syncWindowEnd !== undefined ? { syncWindowEnd } : {}),
  };

  const existing = await prisma.googleIntegration.findUnique({ where: { clientId }, select: { id: true, status: true } });
  if (!existing) return NextResponse.json({ error: "Connect Google before saving resource selections." }, { status: 409 });

  const saved = await prisma.$transaction(async (transaction) => {
    const integration = await transaction.googleIntegration.update({ where: { id: existing.id }, data: values });
    await transaction.auditLog.create({ data: { clientId, actorId: access.user!.id, action: "GOOGLE_INTEGRATION_CONFIGURED", entityType: "GoogleIntegration", entityId: integration.id, after: values } });
    return integration;
  });

  return NextResponse.json({ integration: { clientId: saved.clientId, status: saved.status, ga4PropertyId: saved.ga4PropertyId, gscSiteUrl: saved.gscSiteUrl, gbpAccountId: saved.gbpAccountId, gbpLocationId: saved.gbpLocationId } });
};
export const PATCH = withErrorHandler(_PATCH);
