// ui/BarKarte.jsx — die Karte an der Bar: Bier, Cocktail, Kurzer und der Trichter zur Wahl. Das Glas bekommt man in die Hand und trinkt es mit Q
// (am Handy mit dem Knopf „Trinken“) in Schlucken. Zahlen: ../bar.js GETRAENKE.
// An der großen Bar im Saal (Runde 78): steht jemand hinter dem Tresen, wählt man die Cocktail-Sorte, und die Schicht
// mixt es; dazu „Schicht übernehmen“ (höchstens zwei, ../schicht.js SCHICHT.max).
// Seit Runde 84 (Nutzer 4.12.2026: „die erweiterte auswahl an getränken für spieler anbieten … bei der mainbar
// bestellen“) stehen die Cocktails der Mixstation an der großen Bar immer auf der Karte — ohne Schicht mixt sie der
// Barkeeper, und man bekommt das Glas sofort.
import React, { useEffect } from "react";
import { karteFuer } from "../bar.js";
import { COCKTAILS, REZEPTE, rezeptFarbe } from "../schicht.js";
import { nochmalFuer } from "../inDerHand.js";
import "./schicht.css";

/** Was drin ist, kurz (aus ../schicht.js REZEPTE — dort die genauen Mengen). */
const COCKTAIL_ZEILE = {
  mojito: "Rum, Minze, Limette",
  sunrise: "Tequila, Orange, Grenadine",
  cubalibre: "Rum, Cola, Limette",
  bluelagoon: "Wodka, Curaçao, Zitrone",
  espresso: "Wodka, Kaffee, geshakt",
  pinacolada: "Rum, Kokos, Ananas",
};

/**
 * @param {{ onWahl: (art: string, sorte?: string) => void, onZu: () => void, ort?: string | null, letztes?: object | null,
 *   (letztes: zuletzt bestellt { art, sorte? } — Runde 85, „Nochmal“ als erster Knopf, ../inDerHand.js nochmalFuer)
 *   tresen?: { namen: string[], frei: boolean, onSchicht: () => void } | null }} props
 *   ort: "wiese" am Bierstand der Festwiese — nur dort stehen Maß und Glühwein auf der Karte (bar.js `nur`);
 *   "eis" am Eistresen der Eisbar — dort gibt es nur die vier eigenen Getränke (bar.js karteFuer)
 *   tresen: nur an der großen Bar — namen: wer gerade Schicht hat (leer: der Barkeeper selbst), frei: ob noch Platz ist
 */
export default function BarKarte({ onWahl, onZu, ort = null, tresen = null, letztes = null }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const schicht = !!tresen?.namen.length;
  // (an der großen Bar statt „Cocktail“ die einzelnen Cocktails — mit oder ohne Schicht)
  const karte = karteFuer(ort).filter(([art]) => !(tresen && art === "cocktail"));
  const nochmal = nochmalFuer(letztes, karte, !!tresen);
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
        {schicht && <small className="pk-bar-schicht">Hinter der Bar: {tresen.namen.join(" und ")} — {tresen.namen.length > 1 ? "die beiden mixen" : "mixt"} dir dein Getränk.</small>}
        {/* Runde 85: dasselbe noch einmal — hat den Fokus, Enter bestellt */}
        {nochmal && (
          <button type="button" className="sa-btn pk-bar-nochmal" autoFocus onClick={() => onWahl(nochmal.art, nochmal.sorte)}>
            <i style={{ background: nochmal.farbe }} aria-hidden="true" />
            <span>Nochmal: <b>{nochmal.name}</b></span>
            <small>Enter</small>
          </button>
        )}
        <div className="pk-bar-wahl">
          {karte.map(([art, g]) => (
            <button key={art} type="button" className="sa-rad-feld pk-bar-feld" onClick={() => onWahl(art)}>
              <i style={{ background: g.farbe }} />
              <span>{g.name}</span>
              <small>{g.hinweis}</small>
            </button>
          ))}
        </div>
        {tresen && (
          <div className="pk-bar-wahl pk-bar-cocktails" aria-label="Cocktails">
            {COCKTAILS.map((id) => (
              <button key={id} type="button" className="sa-rad-feld pk-bar-feld" onClick={() => onWahl("cocktail", id)}>
                <i style={{ background: rezeptFarbe(id) }} />
                <span>{REZEPTE[id].name}</span>
                <small>{COCKTAIL_ZEILE[id]}</small>
              </button>
            ))}
          </div>
        )}
        {tresen && tresen.frei && (
          <button type="button" className="sa-btn sa-btn-sm sa-btn-quiet" onClick={tresen.onSchicht}>
            <span>{schicht ? "Mit hinter die Bar" : "Schicht übernehmen — selbst mixen, Trinkgeld bekommen"}</span>
          </button>
        )}
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Doch nichts</span>
        </button>
      </div>
    </div>
  );
}
