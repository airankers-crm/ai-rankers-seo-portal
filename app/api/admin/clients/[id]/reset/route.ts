import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { resetDashboard, ResetError } from "../../../../../../lib/reset";
import type { ResetMode } from "../../../../../../lib/reset";
import { parseBody } from "../../../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const VALID_MODES: ResetMode[] = [
  "discard_drafts",
  "rollback",
  "reset_baseline",
  "remove_overrides",
  "reset_layout",
];

const resetSchema = z.object({
  mode: z.enum(["discard_drafts", "rollback", "reset_baseline", "remove_overrides", "reset_layout"], { message: `Invalid reset mode. Must be one of: ${["discard_drafts", "rollback", "reset_baseline", "remove_overrides", "reset_layout"].join(", ")}` }),
  targetVersionId: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json(
      { error: "Admin authentication is required." },
      { status: 401 },
    );
  }

  const { id: clientId } = await params;
  const parsed = await parseBody(request, resetSchema);
  if (!parsed.success) return parsed.response;
  const { mode, targetVersionId } = parsed.data;

  if (mode === "rollback" && !targetVersionId) {
    return NextResponse.json(
      { error: "targetVersionId is required for rollback mode." },
      { status: 400 },
    );
  }

  try {
    const result = await resetDashboard({
      clientId,
      actorId: access.user.id,
      mode,
      targetVersionId,
    });

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof ResetError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
