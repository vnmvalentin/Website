// pages/Website/Unterstuetzen.jsx — /unterstuetzen: einmal unterstützen (Betrag wählen oder selbst eintragen → Abzeichen „Unterstützer“,
// auf Wunsch Dankesliste) und die Dankesliste. Eigene Seite, getrennt vom Laden (/laden, Laden.jsx: Abo und Designs);
// der Herz-Knopf im Kopf führt hierher. Gibt es erst, wenn verkauft werden darf (config/legal.js → salesVisible).
// Bezahlen und Rückkehr: ladenKauf.jsx.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Heart, Users } from "lucide-react";
import SEO from "../../components/SEO";
import { Page, PageHeader, Section, Button } from "../../components/ui";
import NotFound from "./NotFound";
import { salesVisible } from "../../config/legal";
import { useLanguage } from "../../i18n/language.js";
import { useKonto, oeffneAnmeldung } from "../../utils/konto.js";
import { holeDankesliste, setzeDankesliste, euro, eigenerBetragCent } from "../../utils/laden.js";
import { LADEN_TEXTE } from "./ladenTexte.js";
import { useLaden } from "./useLaden.js";
import { KaufHinweis, KaufFenster } from "./ladenKauf.jsx";

const datum = (ms, lang) => new Date(ms).toLocaleDateString(lang === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "long", year: "numeric" });

export default function Unterstuetzen() {
  if (!salesVisible()) return <NotFound />;
  return <UnterstuetzenSeite />;
}

function UnterstuetzenSeite() {
  const { lang } = useLanguage({ supported: LADEN_TEXTE.langs });
  const t = LADEN_TEXTE.dict(lang);
  const { konto } = useKonto();
  const [liste, setListe] = useState([]);
  const [betrag, setBetrag] = useState(500);
  const [eigener, setEigener] = useState(""); // Feld „Eigener Betrag“ in Euro, wie getippt (Komma oder Buchstaben = ungültig, nie still umgedeutet)
  const [aufListe, setAufListe] = useState(false);
  const [kauf, setKauf] = useState(null); // { typ: "unterstuetzer", betragCent, aufListe }

  const ladeListe = useCallback(() => holeDankesliste().then((d) => setListe(d.namen || [])).catch(() => {}), []);
  useEffect(() => { ladeListe(); }, [ladeListe]);
  const { katalog, mein, setMein, hinweis } = useLaden(konto?.id || null, ladeListe);

  const schalteListe = async (an) => {
    try {
      setMein(await setzeDankesliste(an));
      ladeListe();
    } catch { /* bleibt wie es war */ }
  };

  const verfuegbar = katalog?.verfuegbar !== false;
  const betraege = katalog?.unterstuetzer?.betraege || [];
  const unterstuetzer = mein?.unterstuetzer || null;
  // Eigener Betrag: nur, wenn der Server Grenzen nennt (älterer Server-Stand kennt nur die festen Beträge)
  const minCent = katalog?.unterstuetzer?.minCent || 0;
  const maxCent = katalog?.unterstuetzer?.maxCent || 0;
  const eigenerAn = minCent > 0 && eigener !== "";
  const eigenerCent = eigenerAn ? eigenerBetragCent(eigener, minCent, maxCent) : null;
  // Womit es weitergeht: der eigene Betrag, sobald etwas im Feld steht, sonst der gewählte Knopf
  const gewaehlt = eigenerAn ? eigenerCent : (betraege.includes(betrag) ? betrag : null);

  return (
    <Page width="default" className="py-6 md:py-10">
      <SEO title={t.unterstuetzenMetaTitel} description={t.unterstuetzenMetaBeschreibung} path="/unterstuetzen" lang={lang} />
      <PageHeader kicker={t.unterstuetzenKicker} title={t.unterstuetzenSeiteTitel} description={t.unterstuetzenEinleitung} />

      <KaufHinweis hinweis={hinweis} t={t} />

      <div className="space-y-5">
        {/* Links wofür und was man bekommt, rechts Betrag wählen und weiter */}
        <section aria-labelledby="laden-unterstuetzen" className="rounded-xl border border-rose-300/20 bg-surface/80 overflow-hidden grid md:grid-cols-[1fr_minmax(0,22rem)]">
          <div className="p-5 sm:p-6">
            <h2 id="laden-unterstuetzen" className="font-display text-xl font-bold text-white flex items-center gap-2.5">
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-rose-400/15 border border-rose-300/30 text-rose-300 shrink-0"><Heart size={18} /></span>
              {t.unterstuetzenTitel}
            </h2>
            <p className="mt-3 text-sm text-white/65 leading-relaxed max-w-md">{t.unterstuetzenText}</p>
            <ul className="mt-4 space-y-2">
              {t.vorteile.map((v) => (
                <li key={v} className="flex items-start gap-2.5 text-sm text-white/80">
                  <Check size={15} className="text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" /> {v}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 sm:p-6 bg-black/25 border-t md:border-t-0 md:border-l border-line">
            {!konto ? (
              <div>
                <p className="text-sm text-white/70">{t.anmeldenText}</p>
                <Button className="mt-4" block onClick={oeffneAnmeldung}>{t.anmelden}</Button>
              </div>
            ) : (
              <div className="space-y-4">
                {unterstuetzer && (
                  <div className="rounded-md bg-white/[0.04] p-3 space-y-2">
                    <p className="text-sm text-white/85">{t.duUnterstuetzt(datum(unterstuetzer.seit, lang))}</p>
                    <label className="flex items-center gap-2.5 text-sm text-white/70 cursor-pointer select-none">
                      <input type="checkbox" className="w-4 h-4 accent-accent" checked={unterstuetzer.aufListe} onChange={(e) => schalteListe(e.target.checked)} />
                      {t.listeSchalter}
                    </label>
                    <p className="text-xs text-white/55">{t.nochmal}</p>
                  </div>
                )}
                {betraege.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-white/55 mb-2">{t.betragWaehlen}</p>
                    <div role="group" aria-label={t.betragWaehlen} className="grid grid-cols-2 gap-2">
                      {betraege.map((c) => {
                        const aktiv = !eigenerAn && c === betrag;
                        return (
                          <button key={c} type="button" aria-pressed={aktiv} onClick={() => { setBetrag(c); setEigener(""); }}
                            className={`h-12 rounded-lg border font-display text-lg font-bold tabular-nums transition-colors ${aktiv
                              ? "border-accent bg-accent/20 text-white"
                              : "border-line bg-white/[0.03] text-white/70 hover:text-white hover:border-white/25"}`}>
                            {euro(c, lang)}
                          </button>
                        );
                      })}
                    </div>
                    {/* Eigener Betrag: ganze Euro zwischen Mindest- und Höchstbetrag (Grenzen vom Server, der mitprüft) */}
                    {minCent > 0 && (
                      <div className="mt-3">
                        <label htmlFor="eigener-betrag" className="block text-xs font-semibold text-white/70 mb-1.5">{t.eigenerBetrag}</label>
                        <div className={`flex items-center h-12 rounded-lg border bg-white/[0.03] transition-colors focus-within:border-accent ${eigenerAn
                          ? (eigenerCent ? "border-accent bg-accent/20" : "border-red-400/60")
                          : "border-line"}`}>
                          <input id="eigener-betrag" type="text" inputMode="numeric" autoComplete="off" maxLength={6}
                            value={eigener} onChange={(e) => setEigener(e.target.value.trimStart())}
                            placeholder={t.eigenerBetragPlatzhalter(minCent / 100, maxCent / 100)}
                            aria-describedby="eigener-betrag-hinweis" aria-invalid={eigenerAn && !eigenerCent}
                            className="min-w-0 flex-1 h-full bg-transparent px-3 font-display text-lg font-bold text-white tabular-nums placeholder:text-sm placeholder:font-sans placeholder:font-normal placeholder:text-white/35 focus:outline-none" />
                          <span className="pr-3 font-display text-lg font-bold text-white/55" aria-hidden="true">€</span>
                        </div>
                        <p id="eigener-betrag-hinweis" className={`mt-1.5 text-xs ${eigenerAn && !eigenerCent ? "text-red-300" : "text-white/55"}`}>
                          {t.eigenerBetragHinweis(euro(minCent, lang), euro(maxCent, lang))}
                        </p>
                      </div>
                    )}
                  </div>
                )}
                {!unterstuetzer?.aufListe && (
                  <label className="flex items-center gap-2.5 text-sm text-white/70 cursor-pointer select-none">
                    <input type="checkbox" className="w-4 h-4 accent-accent" checked={aufListe} onChange={(e) => setAufListe(e.target.checked)} />
                    {t.aufListe}
                  </label>
                )}
                <Button block disabled={!verfuegbar || !gewaehlt} onClick={() => setKauf({ typ: "unterstuetzer", betragCent: gewaehlt, aufListe })}>
                  {gewaehlt ? t.weiterMit(euro(gewaehlt, lang)) : t.weiter}
                </Button>
                {!verfuegbar && <p className="text-xs text-amber-300">{t.nichtEingerichtet}</p>}
              </div>
            )}
          </div>
        </section>

        <Section icon={Users} title={t.listeTitel} description={t.listeText}>
          {liste.length === 0 ? (
            <p className="text-sm text-white/50">{t.listeLeer}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {liste.map((n) => (
                <li key={`${n.name}-${n.seit}`} className="inline-flex items-center gap-1.5 rounded-full bg-rose-400/[0.07] border border-rose-300/20 px-3 py-1 text-sm text-white/85"><Heart size={12} className="text-rose-300" aria-hidden="true" /> {n.name}</li>
              ))}
            </ul>
          )}
        </Section>

        <p className="text-sm text-white/55">
          {t.zumLadenText}{" "}
          <Link to="/laden" className="group inline-flex items-center gap-1 font-semibold text-accent-soft hover:text-white transition-colors">
            {t.zumLaden} <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </p>
      </div>

      <KaufFenster kauf={kauf} onClose={() => setKauf(null)} t={t} lang={lang} returnPath="/unterstuetzen" anzahlVorher={unterstuetzer?.anzahl || 0} />
    </Page>
  );
}
