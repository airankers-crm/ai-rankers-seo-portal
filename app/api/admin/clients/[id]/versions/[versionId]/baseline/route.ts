import { NextResponse } from "next/server";
import { requireAdminAccess } from "../../../../../../../../lib/auth/access";
import { captureException } from "../../../../../../../../lib/monitoring/sentry";
import { setBaseline } from "../../../../../../../../lib/publish";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; versionId: string }> },
) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json(
      { error: "Admin authentication is required." },
      { status: 401 },
    );
  }

  const { id: clientId, versionId } = await params;

  try {
    const updated = await setBaseline(clientId, versionId, access.user.id);
    return NextResponse.json({
      version: {
        id: updated.id,
        version: updated.version,
        isBaseline: updated.isBaseline,
      },
    });
  } catch (error) {
    captureException(error, { clientId, versionId });
    return NextResponse.json(
      { error: "Version not found." },
      { status: 404 },
    );
  }
}
