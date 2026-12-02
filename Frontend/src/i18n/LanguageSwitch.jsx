// i18n/LanguageSwitch.jsx — Sprachwahl: ein Knopf mit Globus und dem Kürzel der aktuellen Sprache („DE“), der ein kleines
// Menü mit Flagge und Namen jeder Sprache öffnet. Seit 20.11.2026 statt der nebeneinanderstehenden Flaggen-Knöpfe — ein
// Knopf braucht in der Kopfzeile weniger Platz und wirkt ruhiger.
// Ohne eigenen Stand: Sprache und Wechsel kommen vom Aufrufer (meist aus useLanguage()).
import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { FlagDE, FlagES, FlagGB } from "../components/Flags";

const FLAGS = { de: FlagDE, en: FlagGB, es: FlagES };
// Name je Sprache in der Sprache selbst
const NAMEN = { de: "Deutsch", en: "English", es: "Español" };

/**
 * @param {object} props
 * @param {string} props.lang                 aktuelle Sprache
 * @param {string[]} props.langs              angebotene Sprachen
 * @param {(lang: string) => void} props.onChange
 * @param {string} [props.label]              Name der Sprachwahl für Screenreader, in der aktuellen Sprache
 * @param {boolean} [props.oben]              Menü nach oben öffnen (Fußzeile, unten im Handy-Menü)
 * @param {boolean} [props.links]             Menü an der linken statt der rechten Kante des Knopfs ausrichten
 */
export default function LanguageSwitch({ lang, langs, onChange, label = "Sprache / Language", oben = false, links = false, className = "" }) {
  const [offen, setOffen] = useState(false);
  const ref = useRef(null);
  const knopf = useRef(null);
  const menueId = useId();

  // Klick daneben und Escape schließen; Escape gibt den Fokus an den Knopf zurück
  useEffect(() => {
    if (!offen) return undefined;
    const daneben = (e) => { if (!ref.current?.contains(e.target)) setOffen(false); };
    const taste = (e) => {
      if (e.key !== "Escape") return;
      setOffen(false);
      knopf.current?.focus();
    };
    document.addEventListener("pointerdown", daneben);
    window.addEventListener("keydown", taste);
    return () => {
      document.removeEventListener("pointerdown", daneben);
      window.removeEventListener("keydown", taste);
    };
  }, [offen]);

  // Beim Öffnen steht der Fokus auf der gewählten Sprache, damit Pfeiltasten von dort aus weitergehen
  useEffect(() => {
    if (!offen) return;
    ref.current?.querySelector('[role="menuitemradio"][aria-checked="true"]')?.focus();
  }, [offen]);

  const pfeile = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const punkte = [...(ref.current?.querySelectorAll('[role="menuitemradio"]') || [])];
    const i = punkte.indexOf(document.activeElement);
    const n = punkte.length;
    punkte[(i + (e.key === "ArrowDown" ? 1 : -1) + n) % n]?.focus();
  };

  const waehle = (l) => {
    setOffen(false);
    if (l !== lang) onChange(l);
    knopf.current?.focus();
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        ref={knopf}
        type="button"
        onClick={() => setOffen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={offen}
        aria-controls={offen ? menueId : undefined}
        aria-label={`${label}: ${NAMEN[lang] || lang}`}
        title={label}
        className={`h-9 inline-flex items-center gap-1.5 pl-2 pr-1.5 rounded-md text-xs font-bold uppercase tracking-wide transition-colors ${
          offen ? "bg-white/10 text-white" : "text-white/70 hover:text-white hover:bg-white/[0.07]"
        }`}
      >
        <Globe size={16} aria-hidden="true" />
        <span lang={lang}>{lang}</span>
        <ChevronDown size={12} aria-hidden="true" className={`opacity-60 transition-transform ${offen ? "rotate-180" : ""}`} />
      </button>
      {offen && (
        <div
          id={menueId}
          role="menu"
          aria-label={label}
          onKeyDown={pfeile}
          className={`absolute z-50 ${oben ? "bottom-full mb-1.5" : "top-full mt-1.5"} ${links ? "left-0" : "right-0"} w-44 p-1 rounded-md border border-line bg-surface-raised shadow-2xl shadow-black/50`}
        >
          {langs.map((l) => {
            const Flag = FLAGS[l];
            const aktiv = l === lang;
            return (
              <button
                key={l}
                type="button"
                role="menuitemradio"
                aria-checked={aktiv}
                lang={l}
                onClick={() => waehle(l)}
                className={`flex w-full items-center gap-2.5 h-9 px-2.5 rounded text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:bg-white/10 ${
                  aktiv ? "text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {Flag && <Flag size={18} />}
                <span className="flex-1 text-left">{NAMEN[l] || l}</span>
                {aktiv && <Check size={14} className="text-accent-soft" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
