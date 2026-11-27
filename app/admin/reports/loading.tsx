import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Reports">
      <div className="content" aria-label="Loading reports" role="status">
        <OperationsSkeleton />
      </div>
    </AppShell>
  );
}
