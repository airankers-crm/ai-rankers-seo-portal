import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@ai-rankers/db";
import { AppShell } from "../../../components/app-shell";
import { UserManagement } from "../../../components/user-management";
import { requireAdminAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const access = await requireAdminAccess();
  const currentUserRole = access.user?.role ?? "ADMIN";
  const [users, clients] = await Promise.all([
    prisma.user.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }], include: { client: { select: { id: true, businessName: true } } } }),
    prisma.client.findMany({ orderBy: { businessName: "asc" }, select: { id: true, businessName: true } }),
  ]);

  return <AppShell mode="admin" activeNav="Users"><div className="content users-page"><div className="page-heading users-page-heading"><div><Link className="back-link" href="/admin"><ArrowLeft size={13} /> Back to workspace overview</Link><p className="eyebrow">Administration</p><h1>Users and access</h1><p>Manage roles, workspace assignments, account status, and secure portal access from one place.</p></div></div><UserManagement initialUsers={users.map(({ id, email, name, role, status, authUserId, portalPasswordUpdatedAt, allowedScreens, client }) => ({ id, email, name, role, status, hasAuthAccount: Boolean(authUserId), portalPasswordUpdatedAt: portalPasswordUpdatedAt?.toISOString() ?? null, allowedScreens, client }))} clients={clients} currentUserRole={currentUserRole} /></div></AppShell>;
}
