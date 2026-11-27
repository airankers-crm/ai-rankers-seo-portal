import { AppShell } from "../../../components/app-shell";
import { FormPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="portal" clientName="Client workspace" brandMark="CL" brandAccent="#F26B38" activeNav="Settings">
      <div className="content" aria-label="Loading settings" role="status">
        <FormPageSkeleton fields={5} />
      </div>
    </AppShell>
  );
}
