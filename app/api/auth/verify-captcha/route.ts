import { NextRequest, NextResponse } from "next/server";
import { verifyTurnstileToken } from "../../../../lib/security/turnstile";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";

export const dynamic = "force-dynamic";

const _POST = async (request: NextRequest) => {
  const body = await request.json().catch(() => null) as { token?: string } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || undefined;

  const result = await verifyTurnstileToken(token, ip);
  return NextResponse.json(result, { status: result.success ? 200 : 403, headers: { "Cache-Control": "no-store" } });
};
export const POST = withErrorHandler(_POST);
