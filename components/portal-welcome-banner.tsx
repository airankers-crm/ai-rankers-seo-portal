"use client";

import { CheckCircle2, Circle, Sparkles } from "lucide-react";

type OnboardingStep = {
  label: string;
  done: boolean;
};

export function PortalWelcomeBanner({
  clientName,
  hasMetrics,
  hasReports,
  hasGoals,
}: {
  clientName: string;
  hasMetrics: boolean;
  hasReports: boolean;
  hasGoals: boolean;
}) {
  if (hasMetrics && hasReports && hasGoals) return null;

  const steps: OnboardingStep[] = [
    { label: "Workspace created", done: true },
    { label: "Performance data connected", done: hasMetrics },
    { label: "First report published", done: hasReports },
    { label: "Goals defined", done: hasGoals },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const progressPct = (completedCount / steps.length) * 100;

  return (
    <section className="welcome-banner" aria-label="Getting started">
      <div className="welcome-banner__icon">
        <Sparkles size={24} />
      </div>
      <div className="welcome-banner__content">
        <h2>Welcome to your portal, {clientName}</h2>
        <p>
          Your workspace is set up. As your agency team connects data sources and
          publishes reports, your dashboard will fill in automatically.
        </p>
        <div className="welcome-banner__progress">
          <div className="welcome-banner__progress-track">
            <div
              className="welcome-banner__progress-fill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="welcome-banner__progress-label">
            {completedCount} of {steps.length} steps
          </span>
        </div>
        <ol className="welcome-banner__steps">
          {steps.map((step) => (
            <li
              key={step.label}
              className={step.done ? "welcome-banner__step--done" : ""}
            >
              {step.done ? (
                <CheckCircle2 size={16} />
              ) : (
                <Circle size={16} />
              )}
              {step.label}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
