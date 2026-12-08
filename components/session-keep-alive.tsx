"use client";

import { useEffect } from "react";
import { createAuthClient } from "@neon/auth/next";

const authClient = createAuthClient();
const REFRESH_INTERVAL = 6 * 24 * 60 * 60 * 1000; // 6 days — well before the 30-day expiry

export function SessionKeepAlive() {
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        await authClient.getSession();
      } catch {}
    }, REFRESH_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  return null;
}
