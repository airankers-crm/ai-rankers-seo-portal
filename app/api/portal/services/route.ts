import { NextResponse } from "next/server";
import { requirePortalAccess } from "../../../../lib/auth/access";
import { getPortalServiceEntitlements } from "../../../../lib/portal-services";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _GET = async () => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user?.clientId) {
    return NextResponse.json({ website: true, analytics: true, gbp: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const services = await getPortalServiceEntitlements(access.user.clientId);
  return NextResponse.json(services ?? { website: false, analytics: false, gbp: false }, { headers: { "Cache-Control": "no-store" } });
};
export const GET = withErrorHandler(_GET);
