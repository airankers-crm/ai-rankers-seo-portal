import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Feedback">
      <div className="content" aria-label="Loading feedback" role="status">
        <OperationsSkeleton />
      </div>
    </AppShell>
  );
}
