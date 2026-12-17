"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, Eye, Loader2, UserRound } from "lucide-react";
import { BinaryOrbitsBackground } from "../../components/binary-orbits-background";
import { ThemeToggle } from "../../components/theme-toggle";

export default function DemoLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);

  async function enterDemo() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      if (!response.ok) throw new Error("Failed to start demo session.");
      setRedirecting(true);
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      router.replace("/portal");
      router.refresh();
    } catch {
      setError("Could not start the demo. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="auth-page auth-page-client">
      <div className="auth-theme-control" aria-label="Theme preferences">
        <ThemeToggle />
      </div>
      {redirecting && (
        <div className="auth-redirect-overlay" role="status" aria-label="Opening demo">
          <div className="auth-redirect-skeleton">
            <div className="auth-redirect-skeleton-icon"><Check size={24} /></div>
            <p className="auth-redirect-title">Opening demo portal…</p>
            <p className="auth-redirect-subtitle">Setting up your demo session</p>
            <div className="auth-redirect-bar"><div className="auth-redirect-bar-fill" /></div>
          </div>
        </div>
      )}
      <section className="auth-layout" aria-labelledby="auth-title">
        <section className="auth-card auth-entry-card">
          <Link className="auth-logo" href="/" aria-label="The AI Rankers home">
            <Image className="auth-logo-image" src="/branding/ai-rankers/brand_logo.webp" alt="The AI Rankers" width={183} height={59} priority />
          </Link>

          <div className="auth-heading">
            <span className="auth-audience-label"><Eye size={13} /> Live product demo</span>
            <h1 id="auth-title">Experience the client portal</h1>
            <p>See exactly what your clients see — a branded SEO dashboard with real-time metrics, reports, goals, and notifications.</p>
          </div>

          <div className="demo-preview-client">
            <div className="demo-preview-mark">TR</div>
            <div>
              <strong>Tony Roofing</strong>
              <span>Demo client workspace</span>
            </div>
          </div>

          <button className="button primary auth-submit demo-enter-btn" type="button" onClick={enterDemo} disabled={loading} aria-busy={loading}>
            {loading ? <><Loader2 className="auth-submit-spinner" size={15} /> Preparing demo…</> : <>Enter demo portal <ArrowRight size={15} /></>}
          </button>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <p className="demo-session-note"><span>Read-only demo · No sign-up required · 4-hour session</span></p>

          <div className="auth-divider"><span>or sign in with credentials</span></div>

          <p className="auth-alternate">
            Client sign in? <Link href="/login">Sign in</Link>
          </p>
          <p className="auth-alternate">
            The AI Rankers team member? <Link href="/login?audience=admin">Administrator sign in</Link>
          </p>

          <div className="auth-support-links" aria-label="Login support">
            <a href="mailto:support@theairankers.com">Contact support</a>
            <span aria-hidden="true">·</span>
            <Link href="/privacy">Privacy policy</Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms">Terms of service</Link>
          </div>
        </section>

        <aside className="auth-context" aria-label="Demo information">
          <BinaryOrbitsBackground />
          <div className="auth-context-top"><UserRound size={18} /><span>Client portal</span></div>
          <div className="auth-context-copy">
            <h2>A clear view of your SEO work.</h2>
            <p>Review performance, follow agreed priorities, and keep requests with your agency team in one secure place.</p>
          </div>
          <div className="auth-context-points">
            <span>Organic traffic tracking</span>
            <span>Keyword rankings</span>
            <span>Local SEO performance</span>
            <span>Published reports</span>
            <span>Goals &amp; milestones</span>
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
