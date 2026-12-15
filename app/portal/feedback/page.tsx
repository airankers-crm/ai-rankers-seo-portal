import { prisma } from "@ai-rankers/db";
import { PortalFeedbackPage } from "../../../components/portal-feedback-page";
import { AppShell } from "../../../components/app-shell";
import { requireScreenAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function FeedbackPage() {
  const access = await requireScreenAccess("feedback");
  const isDemo = access.preview;
  const client = isDemo ? null : await prisma.client.findUnique({
    where: { id: access.user?.clientId ?? "__no_client__" },
    select: { businessName: true, brandMark: true, brandAccent: true, timezone: true },
  });
  let recentFeedback: { id: string; category: "ISSUE" | "QUESTION" | "REQUEST" | "PRAISE"; status: "OPEN" | "REVIEWED" | "RESOLVED"; message: string; createdAt: string; replies: { id: string; message: string; createdAt: string; authorName: string }[] }[];
  if (isDemo) {
    const { demoFeedback } = await import("../../../lib/demo/portal-data");
    recentFeedback = demoFeedback.map((f) => ({ id: f.id, category: "REQUEST" as const, status: (f.status === "COMPLETED" ? "RESOLVED" : "OPEN") as "OPEN" | "RESOLVED", message: f.body, createdAt: f.createdAt, replies: f.replies.map((r) => ({ id: r.id, message: r.body, createdAt: r.createdAt, authorName: r.authorName })) }));
  } else {
    const feedbackRecords = access.user?.clientId ? await prisma.feedback.findMany({
      where: { clientId: access.user.clientId },
      select: { id: true, category: true, status: true, message: true, createdAt: true, replies: { orderBy: { createdAt: "asc" }, select: { id: true, message: true, createdAt: true, author: { select: { name: true, email: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }) : [];
    recentFeedback = feedbackRecords.map((item) => ({ ...item, createdAt: item.createdAt.toISOString(), replies: item.replies.map((reply) => ({ id: reply.id, message: reply.message, createdAt: reply.createdAt.toISOString(), authorName: reply.author.name || reply.author.email })) }));
  }
  const clientName = isDemo ? "Tony Roofing" : (client?.businessName ?? "Client workspace");
  return <AppShell mode="portal" clientName={clientName} brandMark={client?.brandMark ?? undefined} brandAccent={client?.brandAccent ?? "#F26B38"} activeNav="Feedback">
    <div className="content portal-feedback-page">
      <div className="page-heading feedback-page-heading">
        <div>
          <p className="eyebrow">Client portal / Support</p>
          <h1>Feedback &amp; support</h1>
          <p>Send a question, request, or update directly to The AI Rankers team.</p>
        </div>
      </div>
      <PortalFeedbackPage timeZone={client?.timezone} recentRequests={recentFeedback} />
    </div>
  </AppShell>;
}
