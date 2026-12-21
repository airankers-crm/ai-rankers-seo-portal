"use client";

import { useState } from "react";
import { Shield, ShieldCheck, ShieldOff, Copy, Download, RefreshCw } from "lucide-react";

type Props = { enabled: boolean };

type SetupState = "idle" | "setup" | "confirm" | "recovery" | "disable";

export function TwoFactorSettings({ enabled: initialEnabled }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [state, setState] = useState<SetupState>("idle");
  const [secret, setSecret] = useState("");
  const [uri, setUri] = useState("");
  const [token, setToken] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function startSetup() {
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setPending(false); return; }
      setSecret(data.secret);
      setUri(data.uri);
      setState("setup");
    } catch { setError("Failed to start setup."); }
    setPending(false);
  }

  async function confirmSetup() {
    if (token.length !== 6) return;
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/setup?step=confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, secret }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setPending(false); return; }
      setRecoveryCodes(data.recoveryCodes);
      setEnabled(true);
      setState("recovery");
    } catch { setError("Verification failed."); }
    setPending(false);
  }

  async function disable2FA() {
    if (token.length !== 6) return;
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setPending(false); return; }
      setEnabled(false);
      setState("idle");
      setToken("");
    } catch { setError("Failed to disable 2FA."); }
    setPending(false);
  }

  async function regenerateCodes() {
    if (token.length !== 6) return;
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setPending(false); return; }
      setRecoveryCodes(data.recoveryCodes);
      setState("recovery");
    } catch { setError("Failed to regenerate codes."); }
    setPending(false);
  }

  function copyRecoveryCodes() {
    navigator.clipboard.writeText(recoveryCodes.join("\n")).catch(() => {});
  }

  if (state === "idle") {
    return (
      <section className="card portal-settings-side-card" id="two-factor" aria-labelledby="2fa-title">
        <div className="portal-settings-side-heading">
          <Shield size={16} />
          <h2 id="2fa-title">Two-Factor Authentication</h2>
        </div>
        {enabled ? (
          <>
            <div className="tfa-status tfa-status-on"><ShieldCheck size={14} /> 2FA is enabled</div>
            <p>Your account is protected with an authenticator app.</p>
            {error && <p className="tfa-error">{error}</p>}
            <div className="tfa-actions">
              <button className="button secondary small" onClick={() => { setState("disable"); setToken(""); setError(""); }}>
                <ShieldOff size={14} /> Disable 2FA
              </button>
              <button className="button secondary small" onClick={() => { setState("setup"); setToken(""); setError(""); startSetup(); }}>
                <RefreshCw size={14} /> Regenerate codes
              </button>
            </div>
          </>
        ) : (
          <>
            <p>Add an extra layer of security using an authenticator app like Google Authenticator or Authy.</p>
            {error && <p className="tfa-error">{error}</p>}
            <button className="button primary small" onClick={startSetup} disabled={pending}>
              {pending ? "Setting up…" : "Enable 2FA"}
            </button>
          </>
        )}
        <style>{twoFactorStyles}</style>
      </section>
    );
  }

  if (state === "setup" || state === "confirm") {
    return (
      <section className="card portal-settings-side-card" id="two-factor" aria-labelledby="2fa-title">
        <div className="portal-settings-side-heading">
          <Shield size={16} />
          <h2 id="2fa-title">Set Up 2FA</h2>
        </div>
        <p className="tfa-step">1. Scan this QR code with your authenticator app:</p>
        {uri && (
          <div className="tfa-qr">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(uri)}`}
              alt="TOTP QR code"
              width={200}
              height={200}
            />
          </div>
        )}
        <p className="tfa-step">2. Enter the 6-digit code from the app:</p>
        {error && <p className="tfa-error">{error}</p>}
        <div className="tfa-input-row">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={token}
            onChange={(e) => setToken(e.target.value.replace(/\D/g, ""))}
            className="tfa-code-input"
          />
          <button className="button primary small" onClick={confirmSetup} disabled={pending || token.length !== 6}>
            {pending ? "Verifying…" : "Verify"}
          </button>
        </div>
        <button className="tfa-cancel" onClick={() => { setState("idle"); setToken(""); setError(""); }}>Cancel</button>
        <style>{twoFactorStyles}</style>
      </section>
    );
  }

  if (state === "recovery") {
    return (
      <section className="card portal-settings-side-card" id="two-factor" aria-labelledby="2fa-title">
        <div className="portal-settings-side-heading">
          <Shield size={16} />
          <h2 id="2fa-title">Recovery Codes</h2>
        </div>
        <p>Save these recovery codes somewhere safe. Each code can only be used once.</p>
        <div className="tfa-codes">
          {recoveryCodes.map((code) => (
            <code key={code}>{code}</code>
          ))}
        </div>
        <div className="tfa-actions">
          <button className="button secondary small" onClick={copyRecoveryCodes}>
            <Copy size={14} /> Copy codes
          </button>
        </div>
        <button className="button primary small" onClick={() => { setState("idle"); setToken(""); setRecoveryCodes([]); }}>Done</button>
        <style>{twoFactorStyles}</style>
      </section>
    );
  }

  if (state === "disable") {
    return (
      <section className="card portal-settings-side-card" id="two-factor" aria-labelledby="2fa-title">
        <div className="portal-settings-side-heading">
          <ShieldOff size={16} />
          <h2 id="2fa-title">Disable 2FA</h2>
        </div>
        <p>Enter a code from your authenticator app to confirm disabling 2FA.</p>
        {error && <p className="tfa-error">{error}</p>}
        <div className="tfa-input-row">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={token}
            onChange={(e) => setToken(e.target.value.replace(/\D/g, ""))}
            className="tfa-code-input"
          />
          <button className="button primary small tfa-danger" onClick={disable2FA} disabled={pending || token.length !== 6}>
            {pending ? "Disabling…" : "Disable"}
          </button>
        </div>
        <button className="tfa-cancel" onClick={() => { setState("idle"); setToken(""); setError(""); }}>Cancel</button>
        <style>{twoFactorStyles}</style>
      </section>
    );
  }

  return null;
}

const twoFactorStyles = `
  .tfa-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8125rem;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 6px;
    margin-bottom: 0.5rem;
  }
  .tfa-status-on {
    background: var(--color-success-bg, #dcfce7);
    color: var(--color-success, #16a34a);
  }
  .tfa-error {
    font-size: 0.8125rem;
    color: var(--color-error, #dc2626);
    margin: 0.25rem 0;
  }
  .tfa-step {
    font-size: 0.8125rem;
    font-weight: 600;
    margin: 0.75rem 0 0.5rem;
  }
  .tfa-qr {
    display: flex;
    justify-content: center;
    padding: 1rem;
    background: #fff;
    border-radius: 8px;
    margin-bottom: 0.5rem;
  }
  .tfa-input-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .tfa-code-input {
    flex: 1;
    text-align: center;
    font-size: 1.25rem;
    letter-spacing: 0.3em;
    font-family: monospace;
    padding: 0.5rem;
    border: 1.5px solid var(--color-border, #e0e0e0);
    border-radius: 6px;
    background: var(--color-bg, #f8f9fa);
    color: var(--color-text, #111);
    outline: none;
  }
  .tfa-code-input:focus {
    border-color: var(--color-primary, #2563eb);
  }
  .tfa-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin: 0.75rem 0;
  }
  .tfa-cancel {
    display: block;
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    color: var(--color-text-secondary, #666);
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: underline;
  }
  .tfa-codes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    padding: 0.75rem;
    background: var(--color-bg, #f8f9fa);
    border-radius: 8px;
    margin: 0.5rem 0;
  }
  .tfa-codes code {
    font-size: 0.8125rem;
    font-family: monospace;
    text-align: center;
    padding: 4px;
  }
  .tfa-danger {
    background: var(--color-error, #dc2626) !important;
  }
  .tfa-danger:hover {
    opacity: 0.9;
  }
`;
