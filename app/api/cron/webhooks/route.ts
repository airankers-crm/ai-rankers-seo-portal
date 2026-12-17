import { NextResponse } from "next/server";
import { processWebhookOutbox, deliverPendingWebhooks } from "../../../../lib/webhooks/dispatch";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const outbox = await processWebhookOutbox();
  const delivery = await deliverPendingWebhooks();

  return NextResponse.json({ outbox, delivery });
}
