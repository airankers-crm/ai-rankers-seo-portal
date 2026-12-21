import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../lib/auth/access";
import { GoogleOAuthError } from "../../../../../lib/google/oauth";
import { syncGoogleClient } from "../../../../../lib/google/sync";
import { parseBody } from "../../../../../lib/validation/parse-body";

const syncSchema = z.object({
  clientId: z.string().trim().min(1, "clientId is required."),
});

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Super Admin authentication is required." }, { status: 401 });

  const parsed = await parseBody(request, syncSchema);
  if (!parsed.success) return parsed.response;
  const { clientId } = parsed.data;

  try {
    const summary = await syncGoogleClient(clientId, "MANUAL");
    return NextResponse.json({ summary }, { status: summary.status === "FAILED" ? 502 : 200 });
  } catch (error) {
    const code = error instanceof GoogleOAuthError ? error.code : "GOOGLE_SYNC_FAILED";
    const status = error instanceof GoogleOAuthError ? error.status : 502;
    return NextResponse.json({ error: "Google sync could not be started.", code }, { status });
  }
}
