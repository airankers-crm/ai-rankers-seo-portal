import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Audit activity">
      <div className="content" aria-label="Loading audit log" role="status">
        <OperationsSkeleton rows={8} />
      </div>
    </AppShell>
  );
}
