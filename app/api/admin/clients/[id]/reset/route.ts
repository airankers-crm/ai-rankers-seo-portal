import { NextResponse } from "next/server";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { resetDashboard, ResetError } from "../../../../../../lib/reset";
import type { ResetMode } from "../../../../../../lib/reset";

export const dynamic = "force-dynamic";

const VALID_MODES: ResetMode[] = [
  "discard_drafts",
  "rollback",
  "reset_baseline",
  "remove_overrides",
  "reset_layout",
];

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
  const body = (await request.json().catch(() => null)) as {
    mode?: unknown;
    targetVersionId?: unknown;
  } | null;

  const mode = typeof body?.mode === "string" ? body.mode : "";
  if (!VALID_MODES.includes(mode as ResetMode)) {
    return NextResponse.json(
      { error: `Invalid reset mode. Must be one of: ${VALID_MODES.join(", ")}` },
      { status: 400 },
    );
  }

  const targetVersionId =
    typeof body?.targetVersionId === "string"
      ? body.targetVersionId
      : undefined;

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
      mode: mode as ResetMode,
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
