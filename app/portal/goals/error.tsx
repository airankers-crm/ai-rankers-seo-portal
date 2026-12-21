"use client";

import { useReportError } from "../../../lib/monitoring/report-error";

export default function GoalsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useReportError(error);
  return <div className="content"><div className="page-heading"><div><h1>Something went wrong</h1><p>We could not load your goals. Please refresh the page.</p></div><button type="button" className="button primary" onClick={() => reset()}>Try again</button></div></div>;
}
