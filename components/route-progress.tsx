"use client";

import { useEffect, useRef, useState } from "react";

let startListeners = new Set<() => void>();
let doneListeners = new Set<() => void>();

export function startRouteProgress() {
  startListeners.forEach((fn) => fn());
}

export function doneRouteProgress() {
  doneListeners.forEach((fn) => fn());
}

export function RouteProgress() {
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const onStart = () => {
      setActive(true);
      setProgress(0);
      setFinishing(false);

      if (intervalRef.current) window.clearInterval(intervalRef.current);
      let p = 0;
      intervalRef.current = window.setInterval(() => {
        p += (90 - p) * 0.08;
        setProgress(p);
      }, 200);
    };

    const onDone = () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setProgress(100);
      setFinishing(true);
      window.setTimeout(() => {
        setActive(false);
        setProgress(0);
        setFinishing(false);
      }, 400);
    };

    startListeners.add(onStart);
    doneListeners.add(onDone);
    return () => {
      startListeners.delete(onStart);
      doneListeners.delete(onDone);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    const originalPushState = history.pushState.bind(history);
    const originalReplaceState = history.replaceState.bind(history);

    history.pushState = function (...args) {
      startRouteProgress();
      originalPushState(...args);
      window.setTimeout(doneRouteProgress, 100);
    };

    history.replaceState = function (...args) {
      originalReplaceState(...args);
    };

    const handlePopState = () => {
      startRouteProgress();
      window.setTimeout(doneRouteProgress, 100);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      history.pushState = originalPushState;
      history.replaceState = originalReplaceState;
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  if (!active) return null;

  return (
    <div
      className={`route-progress${finishing ? " route-progress--done" : ""}`}
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="route-progress__bar"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
