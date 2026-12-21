import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../../../lib/auth/access";
import { getClientPortalReadiness } from "../../../../../../lib/client-readiness";
import { sendEmail } from "../../../../../../lib/email/send";
import { invitationEmail } from "../../../../../../lib/email/templates/invitation";
import { parseBody } from "../../../../../../lib/validation/parse-body";

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("A valid email is required."),
});

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) {
    return NextResponse.json({ error: "Admin authentication is required to invite users." }, { status: 401 });
  }

  const { id: clientId } = await params;
  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true, businessName: true, status: true, contactEmail: true, websiteUrl: true, serviceArea: true, businessPhone: true, businessHours: true, timezone: true, brandMark: true, hasWebsiteSeo: true, hasAnalytics: true, hasGbpSeo: true } });
  if (!client) return NextResponse.json({ error: "Client workspace not found." }, { status: 404 });
  if (client.status !== "ACTIVE") return NextResponse.json({ error: "Invitations can only be created for active client workspaces." }, { status: 409 });

  const readiness = getClientPortalReadiness(client);
  if (!readiness.ready) {
    return NextResponse.json({ error: "Complete the required client portal details before inviting a client.", missingFields: readiness.missing }, { status: 409 });
  }

  const recentInvitations = await prisma.clientInvitation.count({ where: { invitedById: access.user.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recentInvitations >= 20) return NextResponse.json({ error: "Please wait before creating more invitations." }, { status: 429, headers: { "Retry-After": "60" } });

  const parsed = await parseBody(request, inviteSchema);
  if (!parsed.success) return parsed.response;
  const { email } = parsed.data;

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  let invitation;
  try {
    invitation = await prisma.$transaction(async (transaction) => {
      await transaction.clientInvitation.updateMany({
        where: { clientId, email, status: "PENDING" },
        data: { status: "EXPIRED" },
      });

      const created = await transaction.clientInvitation.create({
        data: { clientId, email, role: "CLIENT", tokenHash, expiresAt, invitedById: access.user.id },
      });

      await transaction.auditLog.create({
        data: {
          clientId,
          actorId: access.user.id,
          action: "CLIENT_INVITATION_CREATED",
          entityType: "ClientInvitation",
          entityId: created.id,
          after: { email, role: "CLIENT", expiresAt: expiresAt.toISOString() },
        },
      });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return NextResponse.json({ error: "Another invitation is being created. Please try again." }, { status: 409 });
    throw error;
  }

  const inviteUrl = new URL(`/invite/${token}`, request.url).toString();

  const { subject, html } = invitationEmail({ clientName: client.businessName, inviteUrl, expiresAt });
  const emailResult = await sendEmail(email, subject, html);

  return NextResponse.json({ invitation: { id: invitation.id, email, clientName: client.businessName, expiresAt, inviteUrl, emailSent: emailResult.sent, emailError: emailResult.error } }, { status: 201 });
}
