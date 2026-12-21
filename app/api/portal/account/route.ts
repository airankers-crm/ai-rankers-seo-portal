import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requirePortalAccess } from "../../../../lib/auth/access";
import { defaultPortalPreferences, parsePortalPreferences } from "../../../../lib/portal-preferences";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

const updateAccountSchema = z.object({
  name: z.string().trim().min(2, "Enter a name between 2 and 80 characters.").max(80, "Enter a name between 2 and 80 characters.").optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

const _GET = async () => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) return NextResponse.json({ user: null, preferences: defaultPortalPreferences });
  return NextResponse.json({
    user: { id: access.user.id, name: access.user.name, email: access.user.email },
    preferences: parsePortalPreferences(access.user.portalPreferences),
  });
};
export const GET = withErrorHandler(_GET);

const _PATCH = async (request: Request) => {
  const access = await requirePortalAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Client authentication is required to update your profile." }, { status: 401 });

  const parsed = await parseBody(request, updateAccountSchema);
  if (!parsed.success) return parsed.response;
  const body = parsed.data;

  const hasName = body.name !== undefined;
  const hasPreferences = body.preferences !== undefined;
  if (!hasName && !hasPreferences) return NextResponse.json({ error: "A profile or preference update is required." }, { status: 400 });

  const name = body.name || "";
  const preferences = parsePortalPreferences(body.preferences);

  const user = await prisma.user.update({
    where: { id: access.user.id },
    data: { ...(hasName ? { name } : {}), ...(hasPreferences ? { portalPreferences: preferences } : {}) },
    select: { id: true, name: true, email: true, portalPreferences: true },
  });
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email }, preferences: parsePortalPreferences(user.portalPreferences) });
};
export const PATCH = withErrorHandler(_PATCH);
