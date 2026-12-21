import { NextResponse } from "next/server";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { adminUnlockAccount } from "../../../../../../lib/auth/account-lockout";
import { withErrorHandler } from "../../../../../../lib/monitoring/api-handler";

type RouteContext = { params: Promise<{ id: string }> };

const _POST = async (_request: Request, context: RouteContext) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  await adminUnlockAccount(id);

  return NextResponse.json({ unlocked: true });
};

export const POST = withErrorHandler(_POST);
