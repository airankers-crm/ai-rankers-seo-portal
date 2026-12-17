import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <div className="not-found-logo">
          <Image
            src="/branding/ai-rankers/brand_logo.webp"
            alt="The AI Rankers"
            width={146}
            height={47}
            style={{ width: "146px", height: "auto" }}
            priority
          />
        </div>

        <div className="not-found-icon">
          <Search size={28} />
        </div>

        <h1>Page not found</h1>
        <p>
          The page you're looking for doesn't exist or may have been moved.
          Check the URL, or head back to the dashboard.
        </p>

        <div className="not-found-actions">
          <Link className="button primary" href="/portal">
            <ArrowLeft size={14} /> Client portal
          </Link>
          <Link className="button" href="/admin">
            Admin workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
