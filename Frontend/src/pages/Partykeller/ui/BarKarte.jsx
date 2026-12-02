// ui/BarKarte.jsx — die Karte an der Bar: Bier, Cocktail, Kurzer und der Trichter zur Wahl. Das Glas bekommt man in die Hand und trinkt es mit Q
// (am Handy mit dem Knopf „Trinken“) in Schlucken. Zahlen: ../bar.js GETRAENKE.
import React, { useEffect } from "react";
import { karteFuer } from "../bar.js";

/**
 * @param {{ onWahl: (art: string) => void, onZu: () => void, ort?: string | null }} props
 *   ort: "wiese" am Bierstand der Festwiese — nur dort stehen Maß und Glühwein auf der Karte (bar.js `nur`);
 *   "eis" am Eistresen der Eisbar — dort gibt es nur die vier eigenen Getränke (bar.js karteFuer)
 */
export default function BarKarte({ onWahl, onZu, ort = null }) {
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
      aria-label="Getränk bestellen"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-bar-karte">
        <b>{ort === "eis" ? "Eisbar — was darf es sein?" : "Was darf es sein?"}</b>
        <div className="pk-bar-wahl">
          {karteFuer(ort).map(([art, g]) => (
            <button key={art} type="button" className="sa-rad-feld pk-bar-feld" onClick={() => onWahl(art)}>
              <i style={{ background: g.farbe }} />
              <span>{g.name}</span>
              <small>{g.hinweis}</small>
            </button>
          ))}
        </div>
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Doch nichts</span>
        </button>
      </div>
    </div>
  );
}
