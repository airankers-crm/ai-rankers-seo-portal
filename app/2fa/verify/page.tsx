"use client";

import { useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, ArrowLeft, Key } from "lucide-react";

export default function TwoFactorVerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/portal";

  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"totp" | "recovery">("totp");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token.trim()) return;

    setPending(true);
    setError("");

    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), type: mode }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Verification failed.");
        setPending(false);
        return;
      }

      router.push(redirectTo);
    } catch {
      setError("Something went wrong. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="two-factor-page">
      <div className="two-factor-card">
        <div className="two-factor-icon">
          <Shield size={32} />
        </div>

        <h1>Two-Factor Authentication</h1>
        <p className="two-factor-subtitle">
          {mode === "totp"
            ? "Enter the 6-digit code from your authenticator app."
            : "Enter one of your recovery codes."}
        </p>

        {error && <div className="two-factor-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            inputMode={mode === "totp" ? "numeric" : "text"}
            autoComplete="one-time-code"
            placeholder={mode === "totp" ? "000000" : "xxxxx-xxxxx"}
            maxLength={mode === "totp" ? 6 : 11}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="two-factor-input"
            autoFocus
            disabled={pending}
          />

          <button
            type="submit"
            disabled={pending || !token.trim()}
            className="two-factor-submit"
          >
            {pending ? "Verifying…" : "Verify"}
          </button>
        </form>

        <div className="two-factor-toggle">
          {mode === "totp" ? (
            <button
              type="button"
              onClick={() => { setMode("recovery"); setToken(""); setError(""); }}
              className="two-factor-link"
            >
              <Key size={14} />
              Use a recovery code instead
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setMode("totp"); setToken(""); setError(""); }}
              className="two-factor-link"
            >
              <Shield size={14} />
              Use authenticator app instead
            </button>
          )}
        </div>

        <div className="two-factor-back">
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="two-factor-link"
          >
            <ArrowLeft size={14} />
            Back to login
          </button>
        </div>
      </div>

      <style>{`
        .two-factor-page {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 1rem;
          background: var(--color-bg, #f8f9fa);
        }
        .two-factor-card {
          width: 100%;
          max-width: 400px;
          background: var(--color-surface, #fff);
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          text-align: center;
        }
        .two-factor-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 56px;
          height: 56px;
          border-radius: 12px;
          background: var(--color-primary-light, #e8f4fd);
          color: var(--color-primary, #2563eb);
          margin: 0 auto 1rem;
        }
        .two-factor-card h1 {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 0 0 0.5rem;
          color: var(--color-text, #111);
        }
        .two-factor-subtitle {
          font-size: 0.875rem;
          color: var(--color-text-secondary, #666);
          margin: 0 0 1.5rem;
        }
        .two-factor-error {
          font-size: 0.8125rem;
          color: var(--color-error, #dc2626);
          background: var(--color-error-bg, #fef2f2);
          border-radius: 8px;
          padding: 0.625rem 0.875rem;
          margin-bottom: 1rem;
        }
        .two-factor-input {
          width: 100%;
          text-align: center;
          font-size: 1.5rem;
          letter-spacing: 0.5em;
          font-family: monospace;
          padding: 0.75rem;
          border: 1.5px solid var(--color-border, #e0e0e0);
          border-radius: 8px;
          background: var(--color-bg, #f8f9fa);
          color: var(--color-text, #111);
          outline: none;
          transition: border-color 0.15s;
          box-sizing: border-box;
        }
        .two-factor-input:focus {
          border-color: var(--color-primary, #2563eb);
        }
        .two-factor-submit {
          width: 100%;
          margin-top: 1rem;
          padding: 0.75rem;
          font-size: 0.9375rem;
          font-weight: 600;
          border: none;
          border-radius: 8px;
          background: var(--color-primary, #2563eb);
          color: #fff;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .two-factor-submit:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .two-factor-toggle {
          margin-top: 1.25rem;
        }
        .two-factor-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8125rem;
          color: var(--color-primary, #2563eb);
          background: none;
          border: none;
          cursor: pointer;
          text-decoration: none;
        }
        .two-factor-link:hover {
          text-decoration: underline;
        }
        .two-factor-back {
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid var(--color-border, #e0e0e0);
        }
      `}</style>
    </div>
  );
}
