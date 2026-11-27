import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Sales intake">
      <div className="content" aria-label="Loading sales intake" role="status">
        <OperationsSkeleton />
      </div>
    </AppShell>
  );
}
