import { NextResponse } from "next/server";
import { requirePortalAccess } from "../../../../lib/auth/access";
import { listNotifications } from "../../../../lib/notifications/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const items = await listNotifications(access.user);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
