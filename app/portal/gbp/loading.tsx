import { AppShell } from "../../../components/app-shell";
import { DashboardPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="GBP">
      <div className="content overview-dashboard" aria-label="Loading Google Business Profile" role="status">
        <DashboardPageSkeleton kpiCount={5} />
      </div>
    </AppShell>
  );
}
