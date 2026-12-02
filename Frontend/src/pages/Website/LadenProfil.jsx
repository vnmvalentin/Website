// pages/Website/LadenProfil.jsx — Abschnitt „Laden und Unterstützen“ im Profil: eigener Beitrag (falls vorhanden), die
// gekauften Designs mit dem Weg ins Spiel und die Wege zum Laden (/laden) und zum Unterstützen (/unterstuetzen). Nur zu sehen, wenn verkauft werden darf (Profile.jsx
// prüft salesVisible).
//
// Seit 20.11.2026 eine Karte je Spiel: Anzahl („36 von 36 Designs“), ein paar Vorschaubilder und „+30“, die Namen erst
// aufgeklappt. Vorher standen alle Bilder überlappend in einer Reihe und alle Namen als ein langer Satz — wer viel besaß,
// bekam eine überfüllte Wand.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ArrowRight, ChevronDown } from "lucide-react";
import { Section, Button } from "../../components/ui";
import { holeKatalog, holeMeinStand, euro, nachSpiel } from "../../utils/laden.js";
import { kartenFarbe } from "../../config/uebersichtLook.js";
import { LADEN_TEXTE } from "./ladenTexte.js";

const VORSCHAU = 6; // so viele Bilder je Spiel, der Rest als „+N“

const text = (x, lang) => (x ? x[lang] || x.de : "");

function SpielKarte({ g, gesamt, lang, t }) {
  const bilder = g.artikel.filter((a) => a.bild);
  const zeige = bilder.slice(0, VORSCHAU);
  const rest = g.artikel.length - zeige.length;
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-white/[0.03] p-3.5 min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-white">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: kartenFarbe(g.spiel) || "var(--color-accent)" }} aria-hidden="true" />
            <span className="truncate">{text(g.info.name, lang)}</span>
          </p>
          <p className="mt-0.5 text-xs text-white/55 tabular-nums">{t.profilAnzahl(g.artikel.length, gesamt)}</p>
        </div>
        {g.info.pfad && (
          <Link to={g.info.pfad} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-soft hover:text-white transition-colors">
            {t.spielOeffnen} <ArrowRight size={12} aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" aria-hidden="true">
        {zeige.map((a) => (
          <img key={a.id} src={a.bild} alt="" loading="lazy" title={text(a.name, lang)}
            className="h-11 w-11 rounded-md border border-line bg-black/30 object-cover" />
        ))}
        {rest > 0 && (
          <span className="flex h-11 w-11 items-center justify-center rounded-md border border-line bg-white/[0.05] text-xs font-bold text-white/70 tabular-nums">+{rest}</span>
        )}
      </div>
      {g.info.wo && <p className="text-xs leading-relaxed text-white/55">{text(g.info.wo, lang)}</p>}
      <details className="group">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-white/65 hover:text-white">
          {t.profilAlleNamen}
          <ChevronDown size={13} aria-hidden="true" className="transition-transform group-open:rotate-180" />
        </summary>
        <ul className="mt-2 columns-2 gap-x-4 text-xs text-white/70">
          {g.artikel.map((a) => <li key={a.id} className="break-inside-avoid py-0.5">{text(a.name, lang)}</li>)}
        </ul>
      </details>
    </li>
  );
}

export default function LadenProfil({ lang, kontoId }) {
  const t = LADEN_TEXTE.dict(lang);
  const [unterstuetzer, setUnterstuetzer] = useState(null);
  const [designs, setDesigns] = useState([]); // nach Spiel gruppiert, nur gekaufte
  const [gesamt, setGesamt] = useState({}); // Designs je Spiel im Katalog

  useEffect(() => {
    let alive = true;
    Promise.all([holeMeinStand(), holeKatalog().catch(() => null)]).then(([mein, katalog]) => {
      if (!alive) return;
      setUnterstuetzer(mein.unterstuetzer || null);
      const besitz = new Set(mein.besitz || []);
      const artikel = katalog?.artikel || [];
      setDesigns(nachSpiel(artikel.filter((a) => besitz.has(a.id)), katalog?.spiele));
      const zahl = {};
      for (const a of artikel) zahl[a.spiel] = (zahl[a.spiel] || 0) + 1;
      setGesamt(zahl);
    }).catch(() => {});
    return () => { alive = false; };
  }, [kontoId]);

  return (
    <Section className="lg:col-span-2" icon={Heart} title={t.profilTitel} description={t.profilText}>
      {unterstuetzer && <p className="mb-4 text-sm text-white/85">{t.profilUnterstuetzer(euro(unterstuetzer.summeCent, lang))}</p>}
      {designs.length > 0 && (
        <div className="mb-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/55 mb-2">{t.profilDesigns}</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {designs.map((g) => <SpielKarte key={g.spiel} g={g} gesamt={gesamt[g.spiel]} lang={lang} t={t} />)}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button to="/laden" variant="secondary" icon={ArrowRight}>{t.zumLaden}</Button>
        <Button to="/unterstuetzen" variant="secondary" icon={Heart}>{t.fussLink}</Button>
      </div>
    </Section>
  );
}
