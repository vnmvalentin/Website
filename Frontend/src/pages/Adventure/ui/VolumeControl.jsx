// ui/VolumeControl.jsx — Ton an/aus und Lautstärke, sichtbar in der Kopfleiste (Menüs) und im Spiel oben rechts unter der
// Uhr. Schreibt in ui/settings.js (volume); „Ton aus“ merkt sich die Lautstärke davor in volumeBefore, „Ton an“ holt sie
// zurück. Das Pausenmenü zeigt denselben Wert (alle lesen über subscribeSettings).
import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { updateSettings } from "./settings.js";
import { playSound } from "./sound.js";
import { useTonSchalter } from "./useTonSchalter.js";

// buttonOnly: nur der Knopf Ton an/aus (Handy-Leiste im Spiel; der Regler steht dort im Pausenmenü)
export default function VolumeControl({ compact = false, rangeOnSmall = true, buttonOnly = false, className = "" }) {
  const { pct, silent, toggle } = useTonSchalter();
  // Nach dem Klicken den Fokus abgeben: Solange ein Regler ihn hat, kommen WASD nicht beim Spiel an (render/runner.js
  // überspringt Tasten in Eingabefeldern), und Leertaste würde den Knopf erneut auslösen.
  const release = (e) => e.currentTarget.blur();
  // Beim Loslassen einmal anspielen, damit man die neue Lautstärke hört
  const releaseRange = (e) => { release(e); playSound("pick"); };

  const icon = compact ? 15 : 17;
  return (
    <div className={`av-volume${compact ? " av-volume-compact" : ""} ${className}`}>
      <button type="button" className="av-volume-btn" onClick={toggle} onPointerUp={release}
        title={silent ? "Ton an" : "Ton aus"} aria-label={silent ? "Ton an" : "Ton aus"}>
        {silent ? <VolumeX size={icon} /> : <Volume2 size={icon} />}
      </button>
      {!buttonOnly && <input type="range" min="0" max="100" step="5" value={pct}
        className={`av-volume-range${rangeOnSmall ? "" : " hidden sm:block"}`}
        onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })} onPointerUp={releaseRange}
        aria-label="Lautstärke" title={`Lautstärke ${pct} %`} />}
    </div>
  );
}
