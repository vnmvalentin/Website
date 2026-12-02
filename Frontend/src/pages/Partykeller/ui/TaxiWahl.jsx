// ui/TaxiWahl.jsx — das Taxi vor dem Club: in einen anderen offenen Partykeller fahren (seit 27.11.2026 — Nutzer: statt
// eines zweiten Floors „höchstens, dass man am Taxi die Serverauswahl bekommt“). Die Liste kommt vom Server
// (pk:liste, dieselbe wie auf der Startseite); der eigene Saal fehlt darin. Aussehen wie die Tafel im Aufzug.
// (In Runde 59 fuhr es auch zur Festwiese; seit Runde 60 liegt sie hinter dem Club und man geht zu Fuß — Nutzer:
// „Taxi bleibt für Serverwechsel“.)
import React, { useEffect } from "react";
import { Users } from "lucide-react";

/**
 * @param {{ liste: { code: string, host: string, leute: number, max: number, dj: string | null, titel: string }[] | null,
 *   hier: string, onFahren: (code: string) => void, onUebersicht: () => void, onZu: () => void }} props
 *   liste: null = wird noch geholt
 */
export default function TaxiWahl({ liste, hier, onFahren, onUebersicht, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const andere = (liste || []).filter((l) => l.code !== hier);
  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label="Taxi: in einen anderen Partykeller fahren"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-bar-karte">
        <b>Taxi — wohin?</b>
        {liste === null ? (
          <small>Der Fahrer funkt die Zentrale an …</small>
        ) : andere.length === 0 ? (
          <small>Gerade ist kein anderer Partykeller offen.</small>
        ) : (
          <div className="pk-bar-wahl">
            {andere.map((l) => (
              <button key={l.code} type="button" className="sa-rad-feld pk-bar-feld" disabled={l.leute >= l.max} onClick={() => onFahren(l.code)}>
                <span>{l.host}</span>
                <small>
                  <Users size={12} aria-hidden="true" /> {l.leute}/{l.max} · {l.leute >= l.max ? "voll" : l.titel ? `läuft: ${l.titel}` : l.dj ? `${l.dj} legt auf` : "noch keine Musik"}
                </small>
              </button>
            ))}
          </div>
        )}
        <button type="button" className="sa-btn sa-btn-sm" onClick={onUebersicht}>
          <span>Alle offenen Partykeller</span>
        </button>
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Hierbleiben</span>
        </button>
      </div>
    </div>
  );
}
