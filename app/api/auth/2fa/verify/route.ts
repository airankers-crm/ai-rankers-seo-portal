import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { prisma } from "@ai-rankers/db";
import { getCurrentAppUser } from "../../../../../lib/auth/access";
import { verifyTotp, verifyRecoveryCode } from "../../../../../lib/auth/totp";
import { withErrorHandler } from "../../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../../lib/validation/parse-body";

const verifySchema = z.object({
  token: z.string().min(1, "Enter your verification code."),
  type: z.enum(["totp", "recovery"]).default("totp"),
});

const _POST = async (request: Request) => {
  const user = await getCurrentAppUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  if (!user.totpVerifiedAt || !user.totpSecret) {
    return NextResponse.json({ error: "2FA is not enabled on this account." }, { status: 400 });
  }

  const parsed = await parseBody(request, verifySchema);
  if (!parsed.success) return parsed.response;

  const { token, type } = parsed.data;

  if (type === "recovery") {
    const { valid, remaining } = verifyRecoveryCode(
      token,
      user.recoveryCodes,
    );
    if (!valid) {
      return NextResponse.json({ error: "Invalid recovery code." }, { status: 400 });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { recoveryCodes: remaining },
    });
  } else {
    const valid = verifyTotp(user.totpSecret, token);
    if (!valid) {
      return NextResponse.json({ error: "Invalid code. Check your authenticator app and try again." }, { status: 400 });
    }
  }

  const jar = await cookies();
  jar.set("2fa_verified", user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return NextResponse.json({ verified: true });
};

export const POST = withErrorHandler(_POST);
