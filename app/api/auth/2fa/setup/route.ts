import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@ai-rankers/db";
import { getCurrentAppUser } from "../../../../../lib/auth/access";
import { generateSecret, encryptTotpSecret, getTotpUri, verifyTotp, generateRecoveryCodes, hashRecoveryCode } from "../../../../../lib/auth/totp";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";
import { notifyTwoFactorChange } from "../../../../../lib/email/notify";

const confirmSchema = z.object({
  token: z.string().length(6, "Enter the 6-digit code from your authenticator app."),
  secret: z.string().min(1),
});

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const url = new URL(request.url);
  const step = url.searchParams.get("step");

  if (step === "confirm") {
    const parsed = await parseBody(request, confirmSchema);
    if (!parsed.success) return parsed.response;

    const encrypted = encryptTotpSecret(parsed.data.secret);
    const valid = verifyTotp(encrypted, parsed.data.token);
    if (!valid) {
      return NextResponse.json({ error: "Invalid code. Check your authenticator app and try again." }, { status: 400 });
    }

    const codes = generateRecoveryCodes();
    const hashedCodes = codes.map(hashRecoveryCode);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        totpSecret: encrypted,
        totpVerifiedAt: new Date(),
        recoveryCodes: hashedCodes,
      },
    });

    void notifyTwoFactorChange({ email: user.email, action: "enabled" }).catch(() => undefined);
    return NextResponse.json({ enabled: true, recoveryCodes: codes });
  }

  if (user.totpVerifiedAt) {
    return NextResponse.json({ error: "2FA is already enabled. Disable it first to reconfigure." }, { status: 409 });
  }

  const secret = generateSecret();
  const uri = getTotpUri(secret, user.email);

  return NextResponse.json({ secret, uri });
};

export const POST = withErrorHandler(_POST);
