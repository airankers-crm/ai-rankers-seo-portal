import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { parseBody } from "../../../lib/validation/parse-body";

const DEMO_COOKIE = "demo_session";
const DEMO_TOKEN = process.env.DEMO_SESSION_TOKEN || "ai-rankers-demo-2026";
const DEMO_MAX_AGE = 60 * 60 * 4; // 4 hours

const demoSchema = z.object({
  action: z.string().optional().default(""),
});

export async function POST(request: Request) {
  const parsed = await parseBody(request, demoSchema);
  if (!parsed.success) return parsed.response;

  if (parsed.data.action === "logout") {
    const jar = await cookies();
    jar.delete(DEMO_COOKIE);
    return NextResponse.json({ ok: true });
  }

  const jar = await cookies();
  jar.set(DEMO_COOKIE, DEMO_TOKEN, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEMO_MAX_AGE,
  });

  return NextResponse.json({ ok: true, redirect: "/portal" });
}

export async function DELETE() {
  const jar = await cookies();
  jar.delete(DEMO_COOKIE);
  return NextResponse.json({ ok: true });
}
