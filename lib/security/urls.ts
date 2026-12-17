const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.google",
  "kubernetes.default.svc",
]);

function isBlockedIp(hostname: string): boolean {
  if (hostname.startsWith("[")) return true;
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) return false;
  const [a, b] = parts;
  if (a === 127) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 0) return true;
  if (hostname === "255.255.255.255") return true;
  return false;
}

export function parseSafeHttpUrl(value: string, options?: { allowLocalhost?: boolean }) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;

    const host = parsed.hostname.toLowerCase();
    if (!options?.allowLocalhost && BLOCKED_HOSTNAMES.has(host)) return null;
    if (!options?.allowLocalhost && isBlockedIp(host)) return null;
    if (host.endsWith(".internal") || host.endsWith(".local")) return null;

    return parsed.toString();
  } catch {
    return null;
  }
}
