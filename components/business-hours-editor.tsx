"use client";

import { BUSINESS_DAY_OPTIONS, type BusinessHoursMode, type BusinessHoursSchedule } from "../lib/sales-intake";

export function BusinessHoursEditor({ mode, schedule, error, onModeChange, onScheduleChange }: { mode: BusinessHoursMode; schedule: BusinessHoursSchedule; error?: string; onModeChange: (mode: BusinessHoursMode) => void; onScheduleChange: (schedule: BusinessHoursSchedule) => void }) {
  function updateDay(key: keyof BusinessHoursSchedule, update: Partial<BusinessHoursSchedule[keyof BusinessHoursSchedule]>) {
    onScheduleChange({ ...schedule, [key]: { ...schedule[key], ...update } });
  }

  return (
    <div className="business-hours-editor">
      <div className="business-hours-mode" role="group" aria-label="Business hours type">
        <button type="button" className={mode === "SCHEDULE" ? "active" : ""} onClick={() => onModeChange("SCHEDULE")}>Weekly schedule</button>
        <button type="button" className={mode === "ALWAYS_OPEN" ? "active" : ""} onClick={() => onModeChange("ALWAYS_OPEN")}>Open 24 hours</button>
        <button type="button" className={mode === "BY_APPOINTMENT" ? "active" : ""} onClick={() => onModeChange("BY_APPOINTMENT")}>By appointment</button>
      </div>
      {mode === "SCHEDULE" ? <div className="business-hours-days">{BUSINESS_DAY_OPTIONS.map(({ key, label }) => { const day = schedule[key]; return <div className={`business-hours-day ${day.enabled ? "is-open" : "is-closed"}`} key={key}><label className="business-hours-day-toggle"><span>{label}</span><select aria-label={`${label} availability`} value={day.enabled ? "OPEN" : "CLOSED"} onChange={(event) => updateDay(key, { enabled: event.target.value === "OPEN" })}><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select></label>{day.enabled ? <div className="business-hours-time-fields"><label>Opening time<input type="time" value={day.open} onChange={(event) => updateDay(key, { open: event.target.value })} /></label><span>to</span><label>Closing time<input type="time" value={day.close} onChange={(event) => updateDay(key, { close: event.target.value })} /></label></div> : <span className="business-hours-closed">Not open on this day</span>}</div>; })}</div> : <div className="business-hours-mode-note">{mode === "ALWAYS_OPEN" ? "This business is available 24 hours a day." : "Clients will be served by appointment only."}</div>}
      {error ? <small className="sales-intake-error business-hours-error">{error}</small> : null}
    </div>
  );
}
