/**
 * Health-check endpoint helper.
 * The /api/health/db route already exists; this adds structured output
 * for external uptime monitors (UptimeRobot, BetterStack, etc.).
 */

export type HealthStatus = {
  status: "ok" | "degraded" | "down";
  timestamp: string;
  checks: Record<string, { ok: boolean; latencyMs?: number; error?: string }>;
};

export async function checkHealth(
  checks: Record<string, () => Promise<void>>,
): Promise<HealthStatus> {
  const results: HealthStatus["checks"] = {};
  let allOk = true;

  for (const [name, check] of Object.entries(checks)) {
    const start = Date.now();
    try {
      await check();
      results[name] = { ok: true, latencyMs: Date.now() - start };
    } catch (err) {
      allOk = false;
      results[name] = {
        ok: false,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : "Unknown error",
      };
    }
  }

  return {
    status: allOk ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    checks: results,
  };
}
