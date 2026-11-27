import { AppShell } from "../../../components/app-shell";
import { SkeletonCard, Skeleton, TableSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Integrations">
      <div className="content" aria-label="Loading integrations" role="status">
        <div className="page-heading">
          <div>
            <Skeleton width="130px" height="10px" />
            <Skeleton width="220px" height="30px" radius="9px" />
            <Skeleton width="360px" height="12px" />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </div>
        <TableSkeleton rows={4} />
      </div>
    </AppShell>
  );
}
