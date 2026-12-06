// ui/GeschenkWahl.jsx — Geschenke vom Betreiber (Runde 69, 3.12.2026): in der App „Leute“ klappt beim Betreiber unter
// einer Person diese Auswahl auf (KellerMenue.jsx, Knopf „Geschenk“). Je Stück: schenken oder zurücknehmen (das fragt
// einmal nach). Darüber steht, ob es bleibt (Konto) oder nur für den Abend gilt. Ob es klappt, entscheidet der Server
// (Backend/partykeller/keller.js admin, art „geschenk“); Fehler kommen als Hinweis zurück.
// Runde 75: Darüber ein Feld „Warum?“ — der Text steht im Fenster, das die Person beim Geschenk bekommt (GeschenkKarte.jsx);
// leer steht dort der feste Satz. Höchstens 140 Zeichen (Server: keller.js GRUND_MAX).
import React, { useState } from "react";
import { Gift, Undo2 } from "lucide-react";
import { GESCHENKE, TEILE } from "../teile.js";
import "./geschenke.css";

/**
 * @param {{ person: { id: number, name: string }, stand?: { stuecke: string[], konto: boolean } | null,
 *   onAdmin?: (art: string, mehr: object) => void }} props
 *   stand: aus view.geschenkeVon (nur beim Betreiber) — welche Geschenke die Person hat, ob sie ein Konto hat
 */
export default function GeschenkWahl({ person, stand = null, onAdmin }) {
  const [sicher, setSicher] = useState(0); // Stück, bei dem „Zurücknehmen“ ein zweites Mal geklickt werden muss
  const [grund, setGrund] = useState("");
  const hat = new Set(stand?.stuecke || []);
  return (
    <div className="pk-gs-wahl">
      <p className="pk-gs-hinweis">
        {stand?.konto ? `${person.name} ist mit Konto da: Ein Geschenk bleibt für immer.` : `${person.name} ist ohne Konto da: Ein Geschenk gilt nur für heute Abend.`}
      </p>
      <label className="pk-gs-grund">
        <span>Warum? (steht in ihrem Fenster, freiwillig)</span>
        <input
          className="pk-t-feld"
          maxLength={140}
          value={grund}
          placeholder="z. B. Für die beste Stimmung heute Abend"
          onChange={(e) => setGrund(e.target.value)}
        />
      </label>
      <div className="pk-gs-stuecke">
        {Object.entries(GESCHENKE).map(([nrText, art]) => {
          const nr = Number(nrText);
          const da = hat.has(art);
          return (
            <div key={art} className={`pk-gs-stueck${da ? " da" : ""}`}>
              <i className={`pk-gs-bild pk-gs-${art}`} aria-hidden="true" />
              <b>{TEILE.geschenk[nr - 1]}</b>
              {da ? (
                <button
                  type="button"
                  className={`pk-t-btn pk-t-schmal${sicher === nr ? " an" : ""}`}
                  onClick={() => {
                    if (sicher !== nr) return void setSicher(nr);
                    setSicher(0);
                    onAdmin?.("geschenk", { person: person.id, stueck: nr, weg: true });
                  }}
                  title="Nimmt das Geschenk wieder weg (auch vom Konto)"
                >
                  <Undo2 size={14} /><span>{sicher === nr ? "Wirklich?" : "Zurücknehmen"}</span>
                </button>
              ) : (
                <button type="button" className="pk-t-btn pk-t-schmal pk-t-haupt" onClick={() => onAdmin?.("geschenk", { person: person.id, stueck: nr, grund: grund.trim() })} title={`${person.name} bekommt es — alle im Saal sehen den Moment`}>
                  <Gift size={14} /><span>Schenken</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
