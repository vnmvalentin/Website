// ui/GeschenkKarte.jsx — Geschenk vom Betreiber: das Fenster, das nur die beschenkte Person sieht (Keller.jsx, pk:partyfx
// „geschenk“). Runde 69 war es eine flache Karte oben, die nach neun Sekunden verschwand. Runde 75 (Nutzer 3.12.2026:
// „ein richtiges Aufploppfenster den Spielern geben, wenn ich ihnen was von den Betreiber-Items schenke — am besten mit
// dem Bild, was man bekommen hat, und warum, in einem Fenster schön mittig“):
//   Bild     die eigene Figur MIT dem Stück, live aus der Szene — eine Kamera kreist langsam um sie (saalSzene.js
//            portraet); beim Sternenmantel beginnt sie hinten. Bis das erste Bild da ist, das gemalte Zeichen des Stücks.
//   Warum    was der Betreiber beim Schenken dazugeschrieben hat (Leute-App, GeschenkWahl.jsx); ohne Text der feste Satz.
//   Dazu     was das Stück tut, ob es bleibt (Konto) oder nur für heute gilt, wo man es ablegt.
//   Knöpfe   „Danke sagen“ (der Betreiber bekommt einen Hinweis, Server: keller.js danke) und „Schließen“ (auch Esc).
import React, { useEffect, useRef, useState } from "react";
import { Gift, Heart, X } from "lucide-react";
import { GESCHENKE, TEILE } from "../teile.js";
import "./geschenke.css";

/** Was das Stück tut (in der Sprache der Seite: was man sieht) */
const TEXT = {
  sternenmantel: "Ein Umhang aus Nachthimmel. Nebel ziehen, Sterne funkeln, und wo du gehst, rieselt Sternenstaub.",
  planetenring: "Ein Ring um deinen Kopf, drei Monde mit Schweif kreisen um dich.",
  schallplatte: "Sie dreht sich hinter deinem Kopf, ein Kranz aus Strahlen leuchtet dahinter, Noten steigen auf.",
};
/** Seitenlänge des Bilds in Bildpunkten des Geräts (das Fenster zeigt es mit 300 CSS-Pixeln) */
const BILD = 300;

/**
 * @param {{ stueck: number, grund?: string, dauerhaft?: boolean | null, von?: string, szene?: object | null,
 *   onZu: () => void, onDanke?: () => Promise<boolean> | boolean }} props
 *   stueck: Nummer am Platz „geschenk“ (../teile.js GESCHENKE); grund: Text des Betreibers (leer = fester Satz);
 *   dauerhaft: bleibt am Konto (null = unbekannt); von: Name des Betreibers im Saal; szene: die 3D-Szene (portraet)
 */
export default function GeschenkKarte({ stueck, grund = "", dauerhaft = null, von = "", szene = null, onZu, onDanke }) {
  const art = GESCHENKE[stueck];
  const leinwand = useRef(null);
  const [bildDa, setBildDa] = useState(false);
  const [dank, setDank] = useState("offen"); // offen | gesendet | fehler
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  // das Bild der eigenen Figur: die Szene malt jedes zweite Bild hinein; sobald etwas darin steht, Zeichen ausblenden
  useEffect(() => {
    const c = leinwand.current;
    if (!c || !szene?.portraet) return undefined;
    const pr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(BILD * pr);
    c.height = Math.round(BILD * pr);
    szene.portraet(c, { hinten: art === "sternenmantel" });
    const pruef = setInterval(() => {
      try {
        const px = c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1).data;
        if (px[3] > 0) {
          setBildDa(true);
          clearInterval(pruef);
        }
      } catch {
        clearInterval(pruef);
      }
    }, 150);
    return () => {
      clearInterval(pruef);
      szene.portraet(null);
    };
  }, [szene, art]);
  if (!art) return null;
  const danke = async () => {
    if (dank !== "offen" || !onDanke) return;
    setDank("gesendet");
    if ((await onDanke()) === false) setDank("fehler");
  };
  return (
    <div
      className="sa-rad pk-gs-fenster-hinter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pk-gs-titel"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-gs-fenster">
        <button type="button" className="pk-gs-zu" onClick={onZu} aria-label="Schließen" title="Schließen (Esc)">
          <X size={18} />
        </button>
        <span className="pk-gs-von"><Gift size={15} aria-hidden="true" />Geschenk vom Betreiber</span>
        <div className={`pk-gs-buehne${bildDa ? " da" : ""}`}>
          <canvas ref={leinwand} className="pk-gs-live" aria-label={`Du mit ${TEILE.geschenk[stueck - 1]}`} role="img" />
          <i className={`pk-gs-bild pk-gs-gross pk-gs-${art}`} aria-hidden="true" />
        </div>
        <b id="pk-gs-titel" className="pk-gs-name">{TEILE.geschenk[stueck - 1]}</b>
        <figure className="pk-gs-warum">
          <blockquote>{grund ? `„${grund}“` : "Das gibt es nicht zu kaufen. Ich verschenke es nur an Leute, die mir im Partykeller positiv auffallen."}</blockquote>
          <figcaption>{von ? `${von}, Betreiber` : "Der Betreiber"}</figcaption>
        </figure>
        <p className="pk-gs-was">{TEXT[art]}</p>
        <small className="pk-gs-klein">
          {dauerhaft === false ? "Du bist ohne Konto da: Das Geschenk gilt nur für heute Abend. " : dauerhaft ? "Es bleibt für immer an deinem Konto. " : ""}
          Du trägst es schon. Ablegen kannst du es in der Umkleide unter „Geschenk“.
        </small>
        <div className="pk-gs-knoepfe">
          {onDanke && (
            <button type="button" className="sa-btn" onClick={danke} disabled={dank !== "offen"}>
              <Heart size={16} aria-hidden="true" />
              <span>{dank === "gesendet" ? "Danke ist angekommen" : dank === "fehler" ? "Ging gerade nicht" : "Danke sagen"}</span>
            </button>
          )}
          <button type="button" className="sa-btn sa-btn-ghost" onClick={onZu}>
            <span>Schließen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
