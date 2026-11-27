import { AppShell } from "../../../components/app-shell";
import { FormPageSkeleton } from "../../../components/skeleton";

export default function Loading() {
  return (
    <AppShell mode="admin" activeNav="Users">
      <div className="content" aria-label="Loading users" role="status">
        <FormPageSkeleton fields={4} />
      </div>
    </AppShell>
  );
}
