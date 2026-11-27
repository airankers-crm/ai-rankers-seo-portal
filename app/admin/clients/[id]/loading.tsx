import { AppShell } from "../../../../components/app-shell";
import { DetailPageSkeleton } from "../../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin">
      <div className="content" aria-label="Loading client workspace" role="status">
        <DetailPageSkeleton />
      </div>
    </AppShell>
  );
}
