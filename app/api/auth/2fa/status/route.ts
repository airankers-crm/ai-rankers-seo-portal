import { NextResponse } from "next/server";
import { getCurrentAppUser } from "../../../../../lib/auth/access";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";

const _GET = async () => {
  const user = await getCurrentAppUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  return NextResponse.json({
    enabled: Boolean(user.totpVerifiedAt),
    recoveryCodesRemaining: user.recoveryCodes.length,
  });
};

export const GET = withErrorHandler(_GET);
