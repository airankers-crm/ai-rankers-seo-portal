import { AppShell } from "../../../components/app-shell";
import { DashboardPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Analytics">
      <div className="content overview-dashboard" aria-label="Loading analytics" role="status">
        <DashboardPageSkeleton kpiCount={4} />
      </div>
    </AppShell>
  );
}
