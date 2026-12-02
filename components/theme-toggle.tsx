"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "system" | "light" | "dark";

function getStored(): Theme {
  try {
    const v = localStorage.getItem("theme");
    if (v === "light" || v === "dark") return v;
  } catch {}
  return "system";
}

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") root.setAttribute("data-theme", "dark");
  else if (theme === "light") root.setAttribute("data-theme", "light");
  else root.removeAttribute("data-theme");
}

export function ThemeToggle({ collapsed }: { collapsed?: boolean }) {
  const [theme, setTheme] = useState<Theme>("system");
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  useEffect(() => {
    const syncId = window.setTimeout(() => {
      setTheme(getStored());
      setSystemPrefersDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }, 0);

    return () => window.clearTimeout(syncId);
  }, []);

  function cycle() {
    const next: Theme = theme === "system" ? "dark" : theme === "dark" ? "light" : "system";
    setTheme(next);
    apply(next);
    try { localStorage.setItem("theme", next); } catch {}
  }

  const isDark = theme === "dark" || (theme === "system" && systemPrefersDark);

  return (
    <button className="nav-item theme-toggle" type="button" onClick={cycle} title={`Theme: ${theme}`} aria-label={`Theme: ${theme}`}>
      {isDark ? <Moon size={16} /> : <Sun size={16} />}
      {!collapsed && <span className="nav-item-label">{theme === "system" ? "System theme" : theme === "dark" ? "Dark theme" : "Light theme"}</span>}
    </button>
  );
}
