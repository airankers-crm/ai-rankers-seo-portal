"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { SERVICE_AREA_CITY_SUGGESTIONS, US_STATE_OPTIONS } from "../lib/sales-intake";

export function ServiceAreaEditor({ state, cities, stateError, citiesError, onStateChange, onCitiesChange }: { state: string; cities: string[]; stateError?: string; citiesError?: string; onStateChange: (state: string) => void; onCitiesChange: (cities: string[]) => void }) {
  const suggestions = SERVICE_AREA_CITY_SUGGESTIONS[state] ?? [];
  const [cityInput, setCityInput] = useState("");

  function addCity() {
    const city = cityInput.trim();
    if (!city || cities.some((item) => item.toLowerCase() === city.toLowerCase())) return;
    onCitiesChange([...cities, city].slice(0, 20));
    setCityInput("");
  }

  return (
    <div className="service-area-editor">
      <div className="service-area-state-field"><label>State <span>Required for GBP</span></label><select className={stateError ? "has-error" : ""} value={state} onChange={(event) => onStateChange(event.target.value)}><option value="">Choose a state</option>{US_STATE_OPTIONS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>{stateError ? <small className="sales-intake-error">{stateError}</small> : null}</div>
      <div className="service-area-city-field"><label htmlFor="service-area-city-input">Cities served <span>Multiple allowed</span></label><div className={`service-area-city-entry ${citiesError ? "has-error" : ""}`}><input id="service-area-city-input" list="service-area-city-suggestions" value={cityInput} placeholder={state ? "Type a city and add it" : "Choose a state first"} disabled={!state} onChange={(event) => setCityInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCity(); } }} /><button type="button" className="button" disabled={!state || !cityInput.trim()} onClick={addCity}><Plus size={13} /> Add city</button></div><datalist id="service-area-city-suggestions">{suggestions.map((city) => <option key={city} value={city} />)}</datalist>{cities.length ? <div className="service-area-city-chips">{cities.map((city) => <span key={city}>{city}<button type="button" aria-label={`Remove ${city}`} onClick={() => onCitiesChange(cities.filter((item) => item !== city))}><X size={11} /></button></span>)}</div> : <small>Start typing to see common city suggestions, or add any city manually.</small>}{citiesError ? <small className="sales-intake-error">{citiesError}</small> : null}</div>
    </div>
  );
}
