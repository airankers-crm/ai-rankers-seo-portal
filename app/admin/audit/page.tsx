import { AuditLogViewer } from "../../../components/audit-log-viewer";
import { requireAdminAccess } from "../../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const access = await requireAdminAccess();
  return <AuditLogViewer isPreview={access.preview} />;
}
