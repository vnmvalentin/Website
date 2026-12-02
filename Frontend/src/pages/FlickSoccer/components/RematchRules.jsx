// components/RematchRules.jsx — Regeln für die Revanche, im Abpfiff-Bildschirm des Online-Raums (21.11.2026).
// Vorher ließen sich Tore, Zugzeit, Feld, Wiederholung und Chaos nur in der Lobby einstellen; wer nach einem Spiel
// etwas ändern wollte, musste den Raum verlassen und neu anlegen. Der Gastgeber klappt hier dieselbe Auswahl wie in
// der Lobby auf (MatchOptions), der Gast sieht dieselbe Zeile ohne „ändern". Ändert der Gastgeber etwas, verfallen
// die Revanche-Zusagen (Backend flickSoccer/roomManager.js setSettings).
import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getField } from "../engine/index.js";
import MatchOptions from "./MatchOptions.jsx";

/** „3 Tore · 20 s · Stadion · Wiederholung · Chaos" */
function rulesLine(settings) {
  return [
    settings.goalsToWin === 1 ? "1 Tor" : `${settings.goalsToWin} Tore`,
    settings.turnSeconds ? `${settings.turnSeconds} s Zugzeit` : "ohne Zugzeit",
    getField(settings.field).name,
    settings.replay ? "Wiederholung" : null,
    settings.chaos ? "Chaos" : null,
  ].filter(Boolean).join(" · ");
}

export default function RematchRules({ settings, canEdit, hostName, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fk-rematch-setup mb-3">
      <p className="fk-label mb-2">Regeln für die Revanche</p>
      <div className="flex flex-wrap justify-center gap-2">
        {canEdit ? (
          <button type="button" className="fk-rematch-chip" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="font-bold">{rulesLine(settings)}</span>
            <span className="fk-faint text-[12px]">ändern</span>
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        ) : (
          <span className="fk-rematch-chip">
            <span className="font-bold">{rulesLine(settings)}</span>
            <span className="fk-faint text-[12px]">legt {hostName || "der Gastgeber"} fest</span>
          </span>
        )}
      </div>
      {canEdit && open && (
        <div className="mt-3 text-left">
          <MatchOptions value={settings} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
