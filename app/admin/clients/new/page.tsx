import { prisma } from "@ai-rankers/db";
import { ClientForm } from "../../../../components/client-form";
import { requireAdminAccess } from "../../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function NewClientPage() {
  const access = await requireAdminAccess();
  const salesAgents = access.preview ? [] : await prisma.user.findMany({
    where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });
  return <ClientForm salesAgents={salesAgents} defaultSalesAgentId={access.user?.id ?? salesAgents[0]?.id ?? ""} />;
}
