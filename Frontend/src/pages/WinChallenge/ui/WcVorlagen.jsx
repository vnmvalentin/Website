// ui/WcVorlagen.jsx — Abo-Extra „Challenge-Vorlagen“ (18.11.2026): die aktuelle Liste (Titel + Challenges, ohne
// Spielstand) unter einem Namen sichern und später mit einem Klick wieder laden. Steht im Bereich „Challenges“ unter
// der Kopfzeile, zugeklappt als eine Zeile.
//
// Die Vorlagen liegen im eigenen Dokument (doc.templates, höchstens 10). Neue speichert der Server nur mit Abo
// (Backend/winchallenge/premiumExtras.js mergeTemplates); vorhandene laden und löschen geht immer — es sind die
// eigenen Daten. Laden ersetzt die aktuelle Liste, deshalb fragt der Knopf einmal nach.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { nanoid } from "nanoid";
import { BookMarked, ChevronDown, Trash2 } from "lucide-react";
import { salesVisible } from "../../../config/legal";
import { INPUT, BTN_PRIMARY, BTN_QUIET, LABEL } from "./editorStyles";

const VORLAGEN_MAX = 10; // wie TEMPLATES_MAX in Backend/winchallenge/premiumExtras.js

/** Eine Challenge ohne das, was zum laufenden Stand gehört */
const ohneStand = (item) => {
  const rest = { ...item };
  delete rest.id;
  delete rest.progress;
  delete rest.done;
  return rest;
};

/**
 * @param {object} props
 * @param {object} props.doc      das eigene Dokument
 * @param {(doc: object) => void} props.save
 * @param {boolean} props.premium das angemeldete Konto hat das Abo
 */
export default function WcVorlagen({ t, doc, save, premium }) {
  const [offen, setOffen] = useState(false);
  const [name, setName] = useState("");
  const [frage, setFrage] = useState(null); // ID der Vorlage, deren Laden noch bestätigt werden muss
  const vorlagen = Array.isArray(doc.templates) ? doc.templates : [];
  const benannte = (doc.items || []).filter((i) => String(i.name || "").trim());
  const voll = vorlagen.length >= VORLAGEN_MAX;

  const speichern = () => {
    if (!premium || !benannte.length || voll) return;
    const neu = { id: nanoid(10), name: (name.trim() || doc.title || "Win-Challenge").slice(0, 40), title: doc.title || "", items: benannte.map(ohneStand), savedAt: Date.now() };
    save({ ...doc, templates: [...vorlagen, neu] });
    setName("");
  };
  const laden = (v) => {
    save({ ...doc, title: v.title || doc.title, items: (v.items || []).map((i) => ({ ...i, id: nanoid(8), progress: 0, done: false })) });
    setFrage(null);
  };

  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOffen((x) => !x)} aria-expanded={offen}
        className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-xs font-semibold text-white/60 hover:bg-white/[0.06] hover:text-white transition-colors">
        <BookMarked size={14} aria-hidden="true" />
        <span className="flex-1">{t.vorlagenTitel(vorlagen.length)}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${offen ? "rotate-180" : ""}`} />
      </button>
      {offen && (
        <div className="mt-2 space-y-3 rounded-sm bg-white/[0.04] p-3">
          {!premium && (
            <p className="rounded-sm bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-100">
              {t.vorlagenAbo}
              {salesVisible() && <> <Link to="/laden#abo" className="font-semibold underline underline-offset-2">{t.extrasShop}</Link></>}
            </p>
          )}
          <div>
            <label htmlFor="wc-vorlage-name" className={`${LABEL} mb-1.5 block`}>{t.vorlagenNeu}</label>
            <div className="flex gap-2">
              <input id="wc-vorlage-name" className={`${INPUT} min-w-0 flex-1 px-2.5 py-1.5 text-sm`} value={name} maxLength={40} disabled={!premium}
                placeholder={doc.title || "Win-Challenge"} onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); speichern(); } }} />
              <button type="button" onClick={speichern} disabled={!premium || !benannte.length || voll}
                className={`${BTN_PRIMARY} shrink-0 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40`}>
                {t.vorlagenSpeichern}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-white/40">{voll ? t.vorlagenVoll(VORLAGEN_MAX) : t.vorlagenHinweis}</p>
          </div>
          {vorlagen.length > 0 && (
            <ul className="space-y-1.5">
              {vorlagen.map((v) => (
                <li key={v.id} className="flex items-center gap-2 rounded-sm bg-black/25 px-2.5 py-1.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{v.name}</span>
                    <span className="block text-xs text-white/45">{t.vorlagenAnzahl((v.items || []).length)}</span>
                  </span>
                  {frage === v.id ? (
                    <>
                      <button type="button" onClick={() => laden(v)} className={`${BTN_PRIMARY} shrink-0 px-2.5 py-1 text-xs`}>{t.vorlagenErsetzen}</button>
                      <button type="button" onClick={() => setFrage(null)} className={`${BTN_QUIET} shrink-0 px-2.5 py-1 text-xs`}>{t.vorlagenAbbrechen}</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => setFrage(v.id)} className={`${BTN_QUIET} shrink-0 px-2.5 py-1 text-xs font-semibold`}>{t.vorlagenLaden}</button>
                      <button type="button" onClick={() => save({ ...doc, templates: vorlagen.filter((x) => x.id !== v.id) })} title={t.vorlagenLoeschen(v.name)} aria-label={t.vorlagenLoeschen(v.name)}
                        className={`${BTN_QUIET} shrink-0 p-1.5`}>
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
