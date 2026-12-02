// Rueckfragen.jsx — zeigt, was utils/rueckfrage.js anstößt: die Rückfrage im eigenen Fenster (ui/Dialog.jsx, mit
// Fokusfalle, Escape und Klick daneben = Abbrechen) und die Hinweise unten am Rand. Hängt einmal in App.jsx.
// Mit `wort` steht im Fenster ein Eingabefeld; Bestätigen geht erst, wenn das Wort genau dasteht.
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Dialog, Button, Input } from "./ui";
import { abonniere, liesStand, schliesseHinweis } from "../utils/rueckfrage.js";
import { useLanguage } from "../i18n/language.js";

const TEXTE = {
  de: { titel: "Bist du sicher?", abbrechen: "Abbrechen", bestaetigen: "Bestätigen", schliessen: "Hinweis schließen", eintippen: (w) => `${w} eintippen` },
  en: { titel: "Are you sure?", abbrechen: "Cancel", bestaetigen: "Confirm", schliessen: "Close notice", eintippen: (w) => `Type ${w}` },
};

const ART = {
  fehler: { icon: AlertTriangle, farbe: "text-red-300", rand: "border-red-400/40" },
  ok: { icon: CheckCircle2, farbe: "text-emerald-300", rand: "border-emerald-400/40" },
  info: { icon: Info, farbe: "text-accent-soft", rand: "border-line" },
};

export default function Rueckfragen() {
  const stand = useSyncExternalStore(abonniere, liesStand, liesStand);
  const { lang } = useLanguage({ supported: ["de", "en"] });
  const t = TEXTE[lang] || TEXTE.de;
  const f = stand.frage;
  // Eingabe für `wort` — bei jeder neuen Frage leer
  const [eingabe, setEingabe] = useState("");
  useEffect(() => { setEingabe(""); }, [f?.id]);
  const gesperrt = Boolean(f?.wort) && eingabe.trim() !== f.wort;

  return (
    <>
      <Dialog
        open={Boolean(f)}
        onClose={() => f?.antworte(false)}
        title={f?.titel || t.titel}
        width="sm"
        footer={f && (
          <>
            <Button variant="ghost" onClick={() => f.antworte(false)}>{f.nein || t.abbrechen}</Button>
            <Button variant={f.gefaehrlich ? "danger" : "primary"} disabled={gesperrt} onClick={() => f.antworte(true)}>{f.ja || t.bestaetigen}</Button>
          </>
        )}
      >
        {f && <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">{f.text}</p>}
        {f?.wort && (
          <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (!gesperrt) f.antworte(true); }}>
            <Input value={eingabe} onChange={(e) => setEingabe(e.target.value)} placeholder={t.eintippen(f.wort)}
              aria-label={t.eintippen(f.wort)} autoComplete="off" spellCheck={false} />
          </form>
        )}
      </Dialog>

      {stand.hinweise.length > 0 && createPortal(
        // „site“: Farben und Schrift der Website, auch wenn der Hinweis über einer Spiel-Hülle erscheint
        <div className="site fixed z-[450] bottom-4 left-1/2 -translate-x-1/2 w-[min(28rem,calc(100vw-2rem))] flex flex-col gap-2"
          role="status" aria-live="polite">
          {stand.hinweise.map((h) => {
            const a = ART[h.art] || ART.info;
            return (
              <div key={h.id} className={`flex items-start gap-3 rounded-lg border ${a.rand} bg-surface-raised px-4 py-3 shadow-2xl shadow-black/50`}>
                <a.icon size={18} className={`${a.farbe} shrink-0 mt-0.5`} aria-hidden="true" />
                <p className="flex-1 min-w-0 text-sm text-white/90 leading-relaxed">{h.text}</p>
                <button type="button" onClick={() => schliesseHinweis(h.id)} aria-label={t.schliessen}
                  className="-mr-1 p-1 rounded-md text-white/45 hover:text-white hover:bg-white/5 transition-colors">
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </>
  );
}
