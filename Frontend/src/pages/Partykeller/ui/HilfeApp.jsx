// ui/HilfeApp.jsx — App „Hilfe“ im Menü (Runde 85, Nutzer 4.12.2026):
//
//   Feststecken   „Ich stecke fest“: zurück an den Eingang des Clubs (scene/saalSzene.js rausHelfen)
//   Tasten        alle Tasten auf einer Seite (hilfe.js TASTEN), am Handy stattdessen, wie man mit dem Finger spielt
//   Hinweise      die letzten Hinweise zum Nachlesen, die neuesten oben (Keller.jsx merkt sie, hilfe.js merkeHinweis)
import React, { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { TASTEN } from "../hilfe.js";

const uhrzeit = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

/**
 * @param {{ handy: boolean, pttTaste?: string | null, hinweise: Array<{ text: string, t: number, mal?: number }>,
 *   onFeststecken: () => { ok: boolean, hinweis?: string } }} props
 *   pttTaste: Name der Push-to-talk-Taste, wenn Push-to-talk an ist
 */
export default function HilfeApp({ handy, pttTaste = null, hinweise, onFeststecken }) {
  const [meldung, setMeldung] = useState("");
  const abschnitte = pttTaste
    ? TASTEN.map((a) => (a.titel === "Feiern" ? { ...a, tasten: [...a.tasten, { taste: pttTaste, was: "gehalten: sprechen (Push-to-talk)" }] } : a))
    : TASTEN;
  return (
    <>
      <section>
        <span className="pk-t-label">Festgesteckt?</span>
        <div className="pk-hilfe-fest">
          <p className="pk-t-leer">Kommst du irgendwo nicht mehr heraus, bringt dich der Knopf an den Eingang des Clubs. Was du in der Hand hältst, bleibt dabei.</p>
          <button
            type="button"
            className="pk-t-btn pk-t-haupt"
            onClick={() => {
              const r = onFeststecken?.() || { ok: false };
              setMeldung(r.ok ? "" : r.hinweis || "Das geht gerade nicht.");
            }}
          >
            <LifeBuoy size={15} /><span>Zurück zum Eingang</span>
          </button>
        </div>
        {meldung && <p className="pk-t-warn" role="alert">{meldung}</p>}
      </section>

      {handy && (
        <section>
          <span className="pk-t-label">Mit dem Finger</span>
          <ul className="pk-hilfe-tasten">
            <li><kbd>Tippen</kbd><span>auf den Boden: hinlaufen; auf Leute und Dinge: benutzen</span></li>
            <li><kbd>Wischen</kbd><span>die Sicht drehen</span></li>
            <li><kbd>Knöpfe</kbd><span>unten rechts: springen, sagen und was gerade geht (trinken, abbeißen, aufhören …)</span></li>
            <li><kbd>Menü</kbd><span>oben: dieses Tablet mit Karte, Leuten und Einstellungen</span></li>
          </ul>
        </section>
      )}

      {/* (am Handy keine Tasten — dort gilt „Mit dem Finger“) */}
      {!handy && abschnitte.map((a) => (
        <section key={a.titel}>
          <span className="pk-t-label">{a.titel}</span>
          <ul className="pk-hilfe-tasten">
            {a.tasten.map((t) => (
              <li key={t.taste + t.was}>
                <kbd>{t.taste}</kbd>
                <span>{t.was}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section>
        <span className="pk-t-label">Letzte Hinweise</span>
        {hinweise.length === 0 ? (
          <p className="pk-t-leer">Was unten im Bild als Hinweis auftaucht, kannst du hier nachlesen — die letzten 20.</p>
        ) : (
          <ol className="pk-hilfe-hinweise">
            {hinweise.slice().reverse().map((h, i) => (
              <li key={`${h.t}-${i}`}>
                <time>{uhrzeit(h.t)}</time>
                <span>{h.text}</span>
                {h.mal > 1 && <small>{h.mal}×</small>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
