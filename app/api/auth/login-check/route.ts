import { NextResponse } from "next/server";
import { z } from "zod";
import { isAccountLocked, recordFailedLogin, resetFailedLogins } from "../../../../lib/auth/account-lockout";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const checkSchema = z.object({
  email: z.string().email("Invalid email."),
  event: z.enum(["pre_login", "login_failed", "login_success"]),
});

const _POST = async (request: Request) => {
  const parsed = await parseBody(request, checkSchema);
  if (!parsed.success) return parsed.response;

  const { email, event } = parsed.data;

  if (event === "pre_login") {
    const { locked, minutesRemaining } = await isAccountLocked(email);
    if (locked) {
      return NextResponse.json(
        { locked: true, message: `This account is temporarily locked. Try again in ${minutesRemaining} minute${minutesRemaining === 1 ? "" : "s"}.` },
        { status: 423 },
      );
    }
    return NextResponse.json({ locked: false });
  }

  if (event === "login_failed") {
    const { locked, attemptsRemaining } = await recordFailedLogin(email);
    if (locked) {
      return NextResponse.json(
        { locked: true, message: "Too many failed attempts. Your account has been locked for 15 minutes." },
        { status: 423 },
      );
    }
    return NextResponse.json({ locked: false, attemptsRemaining });
  }

  if (event === "login_success") {
    await resetFailedLogins(email);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid event." }, { status: 400 });
};

export const POST = withErrorHandler(_POST);
