"use client";

import { createContext, useContext, type ReactNode } from "react";

const ScreenAccessContext = createContext<string[] | null>(null);

export function ScreenAccessProvider({ allowedScreens, children }: { allowedScreens: string[]; children: ReactNode }) {
  return <ScreenAccessContext value={allowedScreens}>{children}</ScreenAccessContext>;
}

export function useAllowedScreens() {
  return useContext(ScreenAccessContext);
}
