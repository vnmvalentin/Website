// ui/BudenKarte.jsx — die Karte an den Buden der Festwiese (Runde 84, Nutzer 4.12.2026: „die stände von der festwiese
// sollten auch sachen verkaufen (zuckerwatte und crepe)“): Zuckerwatte in drei Farben, Crêpes mit drei Füllungen. Man
// bekommt es in die Hand und isst es wie den Döner mit B (am Handy mit dem Knopf „Abbeißen“). Kostet nichts — wie Döner
// und Getränke. Werte: ../festwiese.js BUDEN_ESSEN und SPEISEN.
import React, { useEffect } from "react";
import { BUDEN_ESSEN, SPEISEN } from "../festwiese.js";
import "./schicht.css";

/** Farbpunkt einer Sorte: eine Farbe, oder mehrere als Felder nebeneinander (Füllung und was darauf liegt). */
const punkt = (farben) => (farben.length > 1 ? `linear-gradient(135deg, ${farben.map((f, i) => `${f} ${(i * 100) / farben.length}% ${((i + 1) * 100) / farben.length}%`).join(", ")})` : farben[0]);

/**
 * @param {{ was: "zuckerwatte" | "crepe", onWahl: (sorte: string) => void, onZu: () => void }} props
 */
export default function BudenKarte({ was, onWahl, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const S = SPEISEN[was];
  if (!S || !BUDEN_ESSEN[was]) return null;
  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label={`${S.name} holen`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-bar-karte">
        <b>{S.frage}</b>
        <small className="pk-bar-schicht">{S.hinweis}</small>
        <div className="pk-bar-wahl">
          {BUDEN_ESSEN[was].sorten.map((id) => {
            const s = S.sorten[id];
            return (
              <button key={id} type="button" className="sa-rad-feld pk-bar-feld" onClick={() => onWahl(id)}>
                <i style={{ background: punkt(s.farben) }} />
                <span>{s.name}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Doch nichts</span>
        </button>
      </div>
    </div>
  );
}
