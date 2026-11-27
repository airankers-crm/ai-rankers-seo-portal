import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Sync health">
      <div className="content" aria-label="Loading sync health" role="status">
        <OperationsSkeleton />
      </div>
    </AppShell>
  );
}
