import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyTurnstileToken } from "../../../../lib/security/turnstile";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const captchaSchema = z.object({
  token: z.string().min(1, "Captcha token is required."),
});

export const dynamic = "force-dynamic";

const _POST = async (request: NextRequest) => {
  const parsed = await parseBody(request, captchaSchema);
  if (!parsed.success) return parsed.response;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || undefined;

  const result = await verifyTurnstileToken(parsed.data.token, ip);
  return NextResponse.json(result, { status: result.success ? 200 : 403, headers: { "Cache-Control": "no-store" } });
};
export const POST = withErrorHandler(_POST);
