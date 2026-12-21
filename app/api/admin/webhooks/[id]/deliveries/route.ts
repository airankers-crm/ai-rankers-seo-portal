import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { withErrorHandler } from "../../../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const endpoint = await prisma.webhookEndpoint.findUnique({ where: { id }, select: { id: true } });
  if (!endpoint) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const deliveries = await prisma.webhookDelivery.findMany({
    where: { endpointId: id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      event: true,
      status: true,
      attempts: true,
      responseStatus: true,
      error: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json(deliveries);
};
export const GET = withErrorHandler(_GET);
