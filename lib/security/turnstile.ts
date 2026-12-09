const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileResult = {
  success: boolean;
  challenge_ts?: string;
  hostname?: string;
  "error-codes"?: string[];
  action?: string;
  cdata?: string;
};

export function isTurnstileConfigured() {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export function getTurnstileSiteKey() {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
}

export async function verifyTurnstileToken(token: string, remoteIp?: string): Promise<{ success: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) return { success: true };

  if (!token) return { success: false, error: "CAPTCHA verification is required." };

  const body = new URLSearchParams({ secret: secretKey, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  const response = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!response.ok) return { success: false, error: "CAPTCHA verification service is unavailable." };

  const result = await response.json() as TurnstileResult;

  if (!result.success) {
    const codes = result["error-codes"] ?? [];
    if (codes.includes("timeout-or-duplicate")) return { success: false, error: "CAPTCHA has expired. Please try again." };
    if (codes.includes("invalid-input-response")) return { success: false, error: "CAPTCHA verification failed. Please try again." };
    return { success: false, error: "CAPTCHA verification failed." };
  }

  return { success: true };
}
