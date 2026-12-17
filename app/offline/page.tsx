export const metadata = { title: "Offline — The AI Rankers" };

export default function OfflinePage() {
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "24px", fontFamily: "DM Sans, system-ui, sans-serif", background: "linear-gradient(135deg, #2a165b 0%, #1d103f 100%)", color: "#eee8ff" }}>
      <div style={{ textAlign: "center", maxWidth: 400 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📡</div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 12px", fontFamily: "Manrope, sans-serif" }}>You're offline</h1>
        <p style={{ fontSize: 14, lineHeight: 1.6, color: "#b9a9de", margin: "0 0 24px" }}>
          It looks like your connection dropped. The AI Rankers portal needs an internet connection to load your SEO data.
        </p>
        <a
          href="/portal"
          style={{ display: "inline-block", padding: "12px 28px", border: "1px solid rgba(255,255,255,.18)", borderRadius: 10, background: "rgba(255,255,255,.08)", color: "#fff", fontSize: 14, fontWeight: 700, textDecoration: "none", cursor: "pointer" }}
        >
          Try again
        </a>
      </div>
    </div>
  );
}
