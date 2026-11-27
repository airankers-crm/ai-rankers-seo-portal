import { AppShell } from "../../../components/app-shell";
import { FormPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Settings">
      <div className="content" aria-label="Loading settings" role="status">
        <FormPageSkeleton fields={6} />
      </div>
    </AppShell>
  );
}
