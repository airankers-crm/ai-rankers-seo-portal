import { NextResponse } from "next/server";
import { getCurrentAppUser, isAdminRole } from "../../../../lib/auth/access";
import { markAllNotificationsRead, markNotificationRead } from "../../../../lib/notifications/service";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user || user.status !== "ACTIVE" || (user.role !== "CLIENT" && !isAdminRole(user.role))) {
    return NextResponse.json({ error: "Authentication is required to update notifications." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { id?: unknown; all?: unknown } | null;
  if (body?.all === true) {
    const count = await markAllNotificationsRead(user);
    return NextResponse.json({ ok: true, count }, { headers: { "Cache-Control": "no-store" } });
  }

  const notificationId = typeof body?.id === "string" ? body.id.trim() : "";
  if (!notificationId || notificationId.length > 128) {
    return NextResponse.json({ error: "A notification id is required." }, { status: 400 });
  }

  const found = await markNotificationRead(user, notificationId);
  if (!found) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
};
export const POST = withErrorHandler(_POST);
