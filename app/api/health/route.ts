import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = Date.now();
  let dbStatus: "connected" | "unavailable" = "unavailable";
  let dbLatencyMs = -1;

  try {
    const dbStart = Date.now();
    const rows = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    dbLatencyMs = Date.now() - dbStart;
    dbStatus = rows[0]?.ok === 1 ? "connected" : "unavailable";
  } catch {
    dbStatus = "unavailable";
  }

  const mem = process.memoryUsage();
  const healthy = dbStatus === "connected";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database: { status: dbStatus, latencyMs: dbLatencyMs },
      memory: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
      responseMs: Date.now() - start,
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
