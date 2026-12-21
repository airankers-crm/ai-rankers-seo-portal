import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@ai-rankers/db";
import { getCurrentAppUser } from "../../../../../lib/auth/access";
import { verifyTotp, generateRecoveryCodes, hashRecoveryCode } from "../../../../../lib/auth/totp";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";

const regenerateSchema = z.object({
  token: z.string().length(6, "Enter the 6-digit code from your authenticator app."),
});

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  if (!user.totpVerifiedAt || !user.totpSecret) {
    return NextResponse.json({ error: "2FA is not enabled on this account." }, { status: 400 });
  }

  const parsed = await parseBody(request, regenerateSchema);
  if (!parsed.success) return parsed.response;

  const valid = verifyTotp(user.totpSecret, parsed.data.token);
  if (!valid) {
    return NextResponse.json({ error: "Invalid code." }, { status: 400 });
  }

  const codes = generateRecoveryCodes();
  const hashedCodes = codes.map(hashRecoveryCode);

  await prisma.user.update({
    where: { id: user.id },
    data: { recoveryCodes: hashedCodes },
  });

  return NextResponse.json({ recoveryCodes: codes });
};

export const POST = withErrorHandler(_POST);
