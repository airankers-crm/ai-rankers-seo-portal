import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { getWorkspaceSettings } from "../../../../lib/admin-settings";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async () => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ feedback: 0 }, { headers: { "Cache-Control": "no-store" } });

  const settings = await getWorkspaceSettings();
  const feedback = settings.notifyClientFeedback ? await prisma.feedback.count({ where: { status: "OPEN" } }) : 0;
  return NextResponse.json({ feedback }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);

const _POST = async () => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });

  const updated = await prisma.feedback.updateMany({ where: { status: "OPEN" }, data: { status: "REVIEWED" } });
  return NextResponse.json({ markedReviewed: updated.count });
};
export const POST = withErrorHandler(_POST);
