"use client";

import { useEffect } from "react";
import { captureException } from "./sentry";

export function useReportError(error: Error & { digest?: string }) {
  useEffect(() => {
    captureException(error, { digest: error.digest });
  }, [error]);
}
