import { AppShell } from "../../../components/app-shell";
import { FormPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Feedback">
      <div className="content" aria-label="Loading feedback" role="status">
        <FormPageSkeleton fields={3} />
      </div>
    </AppShell>
  );
}
