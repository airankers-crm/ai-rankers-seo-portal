import { NextResponse } from "next/server";
import { requirePortalAccess } from "../../../../lib/auth/access";
import { listNotifications } from "../../../../lib/notifications/service";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async () => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const items = await listNotifications(access.user);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);
