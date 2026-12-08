import type { ReactNode } from "react";
import { SessionKeepAlive } from "../../components/session-keep-alive";

// Every admin route reads the authenticated session and must render per request.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}<SessionKeepAlive /></>;
}
