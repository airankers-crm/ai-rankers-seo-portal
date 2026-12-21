import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { captureMessage } from "../../../../lib/monitoring/sentry";

export const dynamic = "force-dynamic";

const RETENTION_DAYS = Number(process.env.AUDIT_LOG_RETENTION_DAYS) || 90;

const _GET = async (request: Request) => {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

  const deleted = await prisma.auditLog.deleteMany({
    where: {
      createdAt: { lt: cutoff },
      deliveries: { none: {} },
    },
  });

  if (deleted.count > 0) {
    captureMessage(`Audit log cleanup: purged ${deleted.count} entries older than ${RETENTION_DAYS} days`, "info");
  }

  return NextResponse.json({
    purged: deleted.count,
    retentionDays: RETENTION_DAYS,
    cutoff: cutoff.toISOString(),
  });
};

export const GET = withErrorHandler(_GET);
