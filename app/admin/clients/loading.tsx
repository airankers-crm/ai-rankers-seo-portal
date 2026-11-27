import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Clients">
      <div className="content" aria-label="Loading clients" role="status">
        <OperationsSkeleton rows={6} />
      </div>
    </AppShell>
  );
}
