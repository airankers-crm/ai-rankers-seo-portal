import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAppUser, isAdminRole } from "../../../../lib/auth/access";
import { markAllNotificationsRead, markNotificationRead } from "../../../../lib/notifications/service";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const markReadSchema = z.object({
  id: z.string().trim().max(128).optional(),
  all: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user || user.status !== "ACTIVE" || (user.role !== "CLIENT" && !isAdminRole(user.role))) {
    return NextResponse.json({ error: "Authentication is required to update notifications." }, { status: 401 });
  }

  const parsed = await parseBody(request, markReadSchema);
  if (!parsed.success) return parsed.response;
  if (parsed.data.all === true) {
    const count = await markAllNotificationsRead(user);
    return NextResponse.json({ ok: true, count }, { headers: { "Cache-Control": "no-store" } });
  }

  const notificationId = parsed.data.id || "";
  if (!notificationId) {
    return NextResponse.json({ error: "A notification id is required." }, { status: 400 });
  }

  const found = await markNotificationRead(user, notificationId);
  if (!found) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
};
export const POST = withErrorHandler(_POST);
