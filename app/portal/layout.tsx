import type { ReactNode } from "react";
import { SessionKeepAlive } from "../../components/session-keep-alive";

export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return <>{children}<SessionKeepAlive /></>;
}
