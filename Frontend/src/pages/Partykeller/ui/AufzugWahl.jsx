// ui/AufzugWahl.jsx — die Tafel im Aufzug: wohin soll es gehen? Wie die Karte an der Bar (BarKarte.jsx). Die Etage,
// auf der man gerade steht, fehlt in der Auswahl. Etagen: ../ebenen.js EBENE.
import React, { useEffect } from "react";
import { ETAGEN } from "../ebenen.js";

/** @param {{ hier: number, onWahl: (ebene: number) => void, onZu: () => void }} props */
export default function AufzugWahl({ hier, onWahl, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label="Aufzug: Etage wählen"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-bar-karte">
        <b>Wohin soll es gehen?</b>
        <div className="pk-bar-wahl">
          {ETAGEN.filter((x) => x.ebene !== hier).map((x) => (
            <button key={x.ebene} type="button" className="sa-rad-feld pk-bar-feld" onClick={() => onWahl(x.ebene)}>
              <i style={{ background: x.farbe }} />
              <span>{x.name}</span>
              <small>{x.hinweis}</small>
            </button>
          ))}
        </div>
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Hier bleiben</span>
        </button>
      </div>
    </div>
  );
}
