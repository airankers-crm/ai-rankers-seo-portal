import { NextResponse } from "next/server";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { sendTestPing } from "../../../../../../lib/webhooks/dispatch";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await params;

  try {
    const result = await sendTestPing(id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Test ping failed." },
      { status: 502 },
    );
  }
}
