// pages/Website/KronkorkenProfil.jsx — Karte „Kronkorken“ in der Übersicht des Profils: eigener Stand, heute Gesammeltes
// und die letzten Buchungen (Server: GET /api/konto/kronkorken, Backend/konto/kronkorken.js). Ausgeben kann man sie im
// Laden (Reiter „Kronkorken“, LadenKronkorken.jsx — von dort kommt auch die Liste der Buchungen).
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Section, Button } from "../../components/ui";
import { KronkorkenIcon } from "../../components/Kronkorken.jsx";
import { formatKk } from "../../config/kronkorken.js";
import { holeKatalog, holeKronkorken } from "../../utils/laden.js";
import { setzeKronkorken } from "../../utils/konto.js";
import { KronkorkenVerlauf } from "./LadenKronkorken.jsx";
import { LADEN_TEXTE } from "./ladenTexte.js";

export default function KronkorkenProfil({ lang, konto }) {
  const t = LADEN_TEXTE.dict(lang);
  const [daten, setDaten] = useState(null);
  const [katalog, setKatalog] = useState(null);

  useEffect(() => {
    let alive = true;
    holeKronkorken().then((d) => {
      if (!alive) return;
      setDaten(d);
      setzeKronkorken(d.stand);
    }).catch(() => {});
    holeKatalog().then((k) => { if (alive) setKatalog(k); }).catch(() => {});
    return () => { alive = false; };
  }, [konto.id]);

  const spielNamen = useMemo(() => {
    const n = {};
    for (const s of konto.spiele || []) n[s.spiel] = s.name || s.spiel;
    for (const [id, s] of Object.entries(katalog?.spiele || {})) n[id] = s.name?.[lang] || s.name?.de || n[id] || id;
    return n;
  }, [konto.spiele, katalog, lang]);
  const artikelNamen = useMemo(() => Object.fromEntries((katalog?.artikel || []).map((a) => [a.id, a.name?.[lang] || a.name?.de || a.id])), [katalog, lang]);
  const stand = Number.isFinite(konto.kronkorken) ? konto.kronkorken : daten?.stand ?? 0;

  return (
    <Section className="lg:col-span-2" icon={KronkorkenIcon} title={t.kk.profilTitel} description={t.kk.profilText}
      actions={<Button to="/laden#kronkorken" variant="secondary" size="sm" icon={ArrowRight}>{t.kk.zumLaden}</Button>}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div>
          <p className="flex items-center gap-2.5">
            <KronkorkenIcon size={36} />
            <span className="font-display text-4xl font-extrabold tabular-nums text-white">{formatKk(stand, lang)}</span>
          </p>
          {daten?.heute && (
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-white/60">{t.kk.heuteSpielen}</dt><dd className="font-semibold text-white tabular-nums">{t.kk.vonMax(formatKk(daten.heute.xp.verdient, lang), formatKk(daten.heute.xp.max, lang))}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-white/60">{t.kk.heuteZeit}</dt><dd className="font-semibold text-white tabular-nums">{t.kk.vonMax(formatKk(daten.heute.zeit.verdient, lang), formatKk(daten.heute.zeit.max, lang))}</dd></div>
              {daten.heute.trinkgeld && <div className="flex justify-between gap-3"><dt className="text-white/60">{t.kk.heuteTrinkgeld}</dt><dd className="font-semibold text-white tabular-nums">{t.kk.vonMax(formatKk(daten.heute.trinkgeld.verdient, lang), formatKk(daten.heute.trinkgeld.max, lang))}</dd></div>}
            </dl>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-white/55">{t.kk.zuletzt}</h3>
          <KronkorkenVerlauf verlauf={daten?.verlauf || []} spielNamen={spielNamen} artikelNamen={artikelNamen} lang={lang} t={t} max={10} />
        </div>
      </div>
    </Section>
  );
}
