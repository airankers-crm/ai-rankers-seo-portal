import { AppShell } from "../../../../components/app-shell";
import { ReportDetailSkeleton } from "../../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Reports">
      <div className="content overview-dashboard" aria-label="Loading report" role="status">
        <ReportDetailSkeleton />
      </div>
    </AppShell>
  );
}
