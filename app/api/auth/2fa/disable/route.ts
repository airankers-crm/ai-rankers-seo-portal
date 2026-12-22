import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { prisma } from "@ai-rankers/db";
import { getCurrentAppUser } from "../../../../../lib/auth/access";
import { verifyTotp } from "../../../../../lib/auth/totp";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";
import { notifyTwoFactorChange } from "../../../../../lib/email/notify";

const disableSchema = z.object({
  token: z.string().length(6, "Enter the 6-digit code from your authenticator app."),
});

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  if (!user.totpVerifiedAt || !user.totpSecret) {
    return NextResponse.json({ error: "2FA is not enabled on this account." }, { status: 400 });
  }

  const parsed = await parseBody(request, disableSchema);
  if (!parsed.success) return parsed.response;

  const valid = verifyTotp(user.totpSecret, parsed.data.token);
  if (!valid) {
    return NextResponse.json({ error: "Invalid code. Enter the current code from your authenticator app." }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      totpSecret: null,
      totpVerifiedAt: null,
      recoveryCodes: [],
    },
  });

  const jar = await cookies();
  jar.delete("2fa_verified");

  void notifyTwoFactorChange({ email: user.email, action: "disabled" }).catch(() => undefined);
  return NextResponse.json({ disabled: true });
};

export const POST = withErrorHandler(_POST);
