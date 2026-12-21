"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { createAuthClient } from "@neon/auth/next";
import { BinaryOrbitsBackground } from "./binary-orbits-background";
import { ThemeToggle } from "./theme-toggle";
import { TurnstileWidget } from "./turnstile-widget";

const authClient = createAuthClient();

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid") && (normalized.includes("credential") || normalized.includes("password") || normalized.includes("email"))) return "The email or password could not be verified. Check your details and try again.";
  if (normalized.includes("too many") || normalized.includes("rate limit") || normalized.includes("try again later")) return "There have been too many attempts. Please wait a few minutes or reset your password.";
  if (normalized.includes("already") && normalized.includes("exist")) return "An account with this email already exists. Try signing in instead.";
  return message;
}

type AuthAudience = "client" | "admin";

type AccessResult = {
  destination: string;
  isAdmin: boolean;
};

const audienceContent = {
  client: {
    eyebrow: "Client portal",
    title: "Sign in to your client portal",
    description: "Access approved reports, shared SEO activity, and goals for your business.",
    contextTitle: "A clear view of your SEO work.",
    contextCopy: "Review performance, follow agreed priorities, and keep requests with your agency team in one secure place.",
    alternateLabel: "The AI Rankers team member?",
    alternateHref: "/login?audience=admin",
    alternateAction: "Administrator sign in",
    points: ["Private client access", "Role-based workspace", "Built for agency collaboration"],
    icon: UserRound,
  },
  admin: {
    eyebrow: "Agency workspace",
    title: "Administrator sign in",
    description: "Use your authorized agency account to manage clients, reporting operations, and portal access.",
    contextTitle: "Operate every client workspace securely.",
    contextCopy: "Manage client access, reports, goals, and service activity from the internal agency workspace.",
    alternateLabel: "Looking for your client portal?",
    alternateHref: "/login",
    alternateAction: "Client sign in",
    points: ["Client access control", "Reporting operations", "Agency workspace controls"],
    icon: ShieldCheck,
  },
} as const;

export function AuthForm({
  mode,
  redirectTo,
  audience = "client",
  turnstileSiteKey = "",
}: {
  mode: "sign-in" | "sign-up";
  redirectTo: string;
  audience?: AuthAudience;
  turnstileSiteKey?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [rememberMe, setRememberMe] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");

  const isSignIn = mode === "sign-in";
  const content = audienceContent[audience];
  const AudienceIcon = content.icon;
  const emailInvalid = emailTouched && email.length > 0 && !/^\S+@\S+\.\S+$/.test(email);
  const passwordInvalid = passwordTouched && password.length > 0 && password.length < 8;

  function getPasswordStrength(pw: string): { level: number; label: string } {
    if (!pw) return { level: 0, label: "" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: 1, label: "Weak" };
    if (score <= 2) return { level: 2, label: "Fair" };
    if (score <= 3) return { level: 3, label: "Good" };
    return { level: 4, label: "Strong" };
  }
  const passwordStrength = !isSignIn ? getPasswordStrength(password) : null;

  async function resolveDestination() {
    const response = await fetch(`/api/auth/redirect?redirectTo=${encodeURIComponent(redirectTo)}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Your account was verified, but we could not confirm workspace access. Please sign in again.");
    }

    return (await response.json()) as AccessResult;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSuccess("");
    setRippleKey((current) => current + 1);

    try {
      if (turnstileSiteKey && !turnstileToken) {
        setError("Please complete the security verification.");
        return;
      }

      if (turnstileSiteKey && turnstileToken) {
        const captchaCheck = await fetch("/api/auth/verify-captcha", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: turnstileToken }),
        });
        const captchaResult = await captchaCheck.json() as { success: boolean; error?: string };
        if (!captchaResult.success) {
          setError(captchaResult.error ?? "Security verification failed. Please try again.");
          setTurnstileToken("");
          return;
        }
      }

      if (isSignIn) {
        const lockCheck = await fetch("/api/auth/login-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, event: "pre_login" }),
        });
        const lockData = await lockCheck.json() as { locked: boolean; message?: string };
        if (lockData.locked) {
          setError(lockData.message || "Account is temporarily locked.");
          return;
        }
      }

      const result = isSignIn
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ name, email, password });

      if (result.error) {
        if (isSignIn) {
          fetch("/api/auth/login-check", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email, event: "login_failed" }),
          }).then(async (r) => {
            const d = await r.json() as { locked?: boolean; message?: string };
            if (d.locked) setError(d.message || "Account locked due to too many failed attempts.");
          }).catch(() => {});
        }
        setError(friendlyAuthError(result.error.message || "We could not complete that request."));
        return;
      }

      if (isSignIn) {
        fetch("/api/auth/login-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, event: "login_success" }),
        }).catch(() => {});
      }

      const access = await resolveDestination();

      if (audience === "admin" && !access.isAdmin) {
        await authClient.signOut();
        setError("This account does not have administrator access. Use the client portal sign-in instead.");
        return;
      }

      setRedirecting(true);
      setSuccess(audience === "admin" ? "Access confirmed. Opening the agency workspace…" : "Access confirmed. Opening your client portal…");
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      router.replace(access.destination);
      router.refresh();
    } catch (submissionError) {
      setError(friendlyAuthError(submissionError instanceof Error ? submissionError.message : "We could not complete that request. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={`auth-page auth-page-${audience}`}>
      <div className="auth-theme-control" aria-label="Theme preferences">
        <ThemeToggle />
      </div>
      {redirecting && (
        <div className="auth-redirect-overlay" role="status" aria-label="Signing in">
          <div className="auth-redirect-skeleton">
            <div className="auth-redirect-skeleton-icon">
              <Check size={24} />
            </div>
            <p className="auth-redirect-title">
              {audience === "admin" ? "Opening agency workspace…" : "Opening your portal…"}
            </p>
            <p className="auth-redirect-subtitle">Setting up your secure session</p>
            <div className="auth-redirect-bar">
              <div className="auth-redirect-bar-fill" />
            </div>
          </div>
        </div>
      )}
      <section className="auth-layout" aria-labelledby="auth-title">
        <section className="auth-card auth-entry-card">
          <Link className="auth-logo" href="/" aria-label="The AI Rankers home">
            <Image className="auth-logo-image" src="/branding/ai-rankers/brand_logo.webp" alt="The AI Rankers" width={183} height={59} priority />
          </Link>

          <div className="auth-heading">
            <span className="auth-audience-label"><AudienceIcon size={13} /> {content.eyebrow}</span>
            <h1 id="auth-title">{isSignIn ? content.title : "Create your client portal account"}</h1>
            <p>{isSignIn ? content.description : "Create a secure account to access the AI Rankers client portal."}</p>
          </div>

          <form onSubmit={submit} className="auth-form">
            <button className="button auth-social-btn" type="button" onClick={async () => {
              setPending(true); setError("");
              try {
                await authClient.signIn.social({ provider: "google", callbackURL: redirectTo });
              } catch { setError("Google sign-in is not configured yet. Use email and password."); setPending(false); }
            }} disabled={pending}>
              <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#34A853" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 019.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.9 23.9 0 000 24c0 3.77.9 7.35 2.56 10.78l7.97-6.19z"/><path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
              Continue with Google
            </button>

            <div className="auth-divider"><span>or</span></div>

            {!isSignIn && (
              <label>
                Full name
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
              </label>
            )}
            <div className="auth-field">
              <label htmlFor="auth-email">Work email</label>
              <div className="auth-input-wrap">
                <Mail size={16} aria-hidden="true" />
                <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} onBlur={() => setEmailTouched(true)} autoComplete="email" autoFocus required aria-invalid={emailInvalid} aria-describedby={emailInvalid ? "auth-email-error" : undefined} />
              </div>
              {emailInvalid ? <p className="auth-field-error" id="auth-email-error"><AlertCircle size={12} /> Enter a valid work email.</p> : null}
            </div>
            <div className="auth-field">
              <div className="auth-field-heading">
                <label htmlFor="auth-password">Password</label>
                {isSignIn && (
                  <button className="auth-password-toggle" type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showPassword ? "Hide" : "Show"}
                  </button>
                )}
              </div>
              <div className="auth-input-wrap">
                <LockKeyhole size={16} aria-hidden="true" />
                <input id="auth-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} onBlur={() => { setPasswordTouched(true); setCapsLockOn(false); }} onKeyDown={(event) => setCapsLockOn(event.getModifierState("CapsLock"))} onKeyUp={(event) => setCapsLockOn(event.getModifierState("CapsLock"))} autoComplete={isSignIn ? "current-password" : "new-password"} minLength={8} required aria-invalid={passwordInvalid} aria-describedby={capsLockOn ? "auth-password-caps" : passwordInvalid ? "auth-password-error" : undefined} />
              </div>
              {capsLockOn ? <p className="auth-field-hint warning" id="auth-password-caps">Caps Lock is on.</p> : null}
              {passwordInvalid ? <p className="auth-field-error" id="auth-password-error"><AlertCircle size={12} /> Use at least 8 characters.</p> : null}
              {!isSignIn && password.length > 0 && passwordStrength && (
                <div className="auth-password-strength" aria-label={`Password strength: ${passwordStrength.label}`}>
                  <div className="auth-password-strength-bar">
                    {[1, 2, 3, 4].map((seg) => (
                      <span key={seg} className={`auth-password-strength-seg${seg <= passwordStrength.level ? ` active level-${passwordStrength.level}` : ""}`} />
                    ))}
                  </div>
                  <span className={`auth-password-strength-label level-${passwordStrength.level}`}>{passwordStrength.label}</span>
                </div>
              )}
            </div>
            {isSignIn && (
              <label className="auth-remember">
                <input
                  type="checkbox"
                  className="auth-remember-toggle"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span className="auth-remember-label">Remember this device</span>
              </label>
            )}
            <TurnstileWidget siteKey={turnstileSiteKey} onToken={setTurnstileToken} onExpire={() => setTurnstileToken("")} />
            {error && <p className="auth-error" role="alert">{error}</p>}
            {success ? <p className="auth-success" role="status">{success}</p> : null}
            <button className="button primary auth-submit" disabled={pending} aria-busy={pending}>
              {pending ? <><Loader2 className="auth-submit-spinner" size={15} /> Checking access…</> : isSignIn ? "Sign in securely" : "Create client account"}
            </button>
          </form>

          {isSignIn && (
            <Link className="auth-recovery" href={`/auth/reset-password?redirectTo=${encodeURIComponent(audience === "admin" ? "/login?audience=admin" : "/login")}`}>
              Forgot your password?
            </Link>
          )}

          {audience === "client" && (
            <p className="auth-switch">
              {isSignIn ? "Need a client portal account?" : "Already have an account?"}{" "}
              <Link href={isSignIn ? "/client/request-access" : `/login?redirectTo=${encodeURIComponent(redirectTo)}`}>
                {isSignIn ? "Create one" : "Sign in"}
              </Link>
            </p>
          )}

          {isSignIn && (
            <p className="auth-alternate">
              {content.alternateLabel} <Link href={content.alternateHref}>{content.alternateAction}</Link>
            </p>
          )}

          <div className="auth-support-links" aria-label="Login support">
            <a href="mailto:support@theairankers.com">Contact support</a>
            <span aria-hidden="true">·</span>
            <Link href="/privacy">Privacy policy</Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms">Terms of service</Link>
          </div>
        </section>

        <aside className="auth-context" aria-label={`${content.eyebrow} information`}>
          <BinaryOrbitsBackground rippleKey={rippleKey} />
          <div className="auth-context-top"><AudienceIcon size={18} /><span>{content.eyebrow}</span></div>
          <div className="auth-context-copy">
            <h2>{content.contextTitle}</h2>
            <p>{content.contextCopy}</p>
          </div>
          <div className="auth-context-points">
            {content.points.map((point) => <span key={point}>{point}</span>)}
          </div>

          <div className="auth-social-proof">
            <div className="auth-social-proof-avatars">
              <span>JR</span>
              <span>KL</span>
              <span>AM</span>
              <span>+</span>
            </div>
            <div className="auth-social-proof-text">
              <strong>Trusted by 40+ businesses</strong>
              <small>SEO reporting they actually use</small>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
