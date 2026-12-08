import type { ReactNode } from "react";
import { SessionKeepAlive } from "../../components/session-keep-alive";
import { ScreenAccessProvider } from "../../components/screen-access-provider";
import { getCurrentAppUser } from "../../lib/auth/access";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentAppUser();
  const allowedScreens = (user?.allowedScreens as string[] | null) ?? [];

  return (
    <ScreenAccessProvider allowedScreens={allowedScreens}>
      {children}
      <SessionKeepAlive />
    </ScreenAccessProvider>
  );
}
