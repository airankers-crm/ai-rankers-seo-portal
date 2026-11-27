import { AppShell } from "../../../components/app-shell";
import { OperationsSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Reports">
      <div className="content" aria-label="Loading reports" role="status">
        <OperationsSkeleton />
      </div>
    </AppShell>
  );
}
