// pages/Website/LadenKronkorken.jsx — Reiter „Kronkorken“ im Laden (/laden#kronkorken, Laden.jsx): oben der eigene Stand
// mit dem heute Gesammelten und daneben, wie man an Kronkorken kommt (Zahlen vom Server, Backend/konto/kronkorken.js),
// darunter alles, was es für Kronkorken gibt (LadenBalken mit waehrung="kk"). Ohne Anmeldung steht statt des Stands die
// Einladung zum Anmelden — erklärt wird trotzdem alles.
//
// KronkorkenVerlauf zeigt die letzten Buchungen; derselbe Baustein steht im Profil (KronkorkenProfil.jsx).
import { Link } from "react-router-dom";
import { Award, Check, Gamepad2, Gift, Martini, Music } from "lucide-react";
import { Button } from "../../components/ui";
import { KronkorkenBetrag, KronkorkenIcon } from "../../components/Kronkorken.jsx";
import { formatKk } from "../../config/kronkorken.js";
import { setPreis } from "../../utils/laden.js";
import { kartenFarbe } from "../../config/uebersichtLook.js";
import { oeffneAnmeldung } from "../../utils/konto.js";
import LadenBalken from "./LadenBalken.jsx";

const WEGE = [
  { key: "spielen", icon: Gamepad2 },
  { key: "abzeichen", icon: Award },
  { key: "zeit", icon: Music },
  { key: "trinkgeld", icon: Martini },
  { key: "start", icon: Gift },
];


/** Eine Zeile „heute gesammelt“: Name, Zahl von Grenze */
function HeuteZeile({ titel, wert, lang, t }) {
  return (
    <li className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <span className="text-white/65">{titel}</span>
      <span className="font-semibold text-white tabular-nums">{t.kk.vonMax(formatKk(wert.verdient, lang), formatKk(wert.max, lang))}</span>
    </li>
  );
}

/**
 * Letzte Buchungen: Datum, wofür, ± Menge.
 * @param {object} props
 * @param {{ menge: number, grund: string, ref: string|null, at: number }[]} props.verlauf
 * @param {Record<string, string>} props.spielNamen   Spiel-ID → Name
 * @param {Record<string, string>} props.artikelNamen Artikel-ID → Name in der Sprache
 */
export function KronkorkenVerlauf({ verlauf = [], spielNamen = {}, artikelNamen = {}, lang, t, max = 8 }) {
  if (!verlauf.length) return <p className="text-sm text-white/55">{t.kk.verlaufLeer}</p>;
  const g = t.kk.grund;
  const spiel = (id) => (id === "website" ? t.kk.website : spielNamen[id] || id || "");
  const wofuer = (b) => {
    if (b.grund === "start") return g.start(b.ref);
    if (b.grund === "laden" || b.grund === "zurueck") return g[b.grund](artikelNamen[b.ref] || b.ref || "");
    if (g[b.grund]) return g[b.grund](spiel(b.ref));
    return g.sonst();
  };
  const datum = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "short" });
  return (
    <ul className="divide-y divide-white/5">
      {verlauf.slice(0, max).map((b, i) => (
        <li key={`${b.at}-${i}`} className="flex items-baseline gap-3 py-2 text-sm">
          <span className="w-14 shrink-0 text-xs text-white/45 tabular-nums">{datum.format(new Date(b.at))}</span>
          <span className="min-w-0 flex-1 truncate text-white/80" title={wofuer(b)}>{wofuer(b)}</span>
          <span className={`shrink-0 font-semibold tabular-nums ${b.menge >= 0 ? "text-emerald-200" : "text-white/70"}`}>
            {b.menge >= 0 ? "+" : "−"}{formatKk(Math.abs(b.menge), lang)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Sets (Runde 53, Backend/laden/katalogPartykeller.js PK_SETS): je Set eine Karte mit den Bildern seiner Stücke, dem
 * Preis einzeln und dem Preis für dich (nur das Fehlende, mit Rabatt — utils/laden.js setPreis rechnet wie der Server).
 */
function SetListe({ sets, besitz = [], stand, lang, t, onKauf }) {
  const s = t.sets;
  const artikelVon = new Map(sets.flatMap((x) => x.artikel).map((a) => [a.id, a]));
  return (
    <section aria-labelledby="kk-sets" className="mb-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h3 id="kk-sets" className="font-display text-base font-bold text-white">{s.titel}</h3>
        <p className="text-xs text-white/55">{s.text}</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {sets.map((set) => {
          const { fehlen, preis } = setPreis(set, artikelVon, besitz);
          const voll = set.teile.reduce((n, id) => n + (artikelVon.get(id)?.preisKk || 0), 0);
          const komplett = fehlen.length === 0;
          const fehlt = stand !== null ? Math.max(0, preis - stand) : 0;
          const zu = set.artikel.some((a) => fehlen.includes(a.id) && a.saison && a.saison.offen === false);
          const name = set.name[lang] || set.name.de;
          return (
            <li key={set.id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-white">{name}</p>
                  <p className="text-xs text-white/55">
                    <span>{s.stuecke(set.teile.length)}</span>
                    {" · "}
                    <span className="text-accent-2">{s.rabatt(Math.round(set.rabatt * 100))}</span>
                  </p>
                </div>
                <ul className="flex shrink-0 -space-x-2" aria-hidden="true">
                  {set.artikel.slice(0, 5).map((a) => (
                    <li key={a.id} className="h-10 w-10 overflow-hidden rounded-md border border-line bg-black">
                      {a.bild && <img src={a.bild} alt="" loading="lazy" className={`h-full w-full object-cover ${besitz.includes(a.id) ? "opacity-40" : ""}`} />}
                    </li>
                  ))}
                </ul>
              </div>
              {komplett ? (
                <p className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-accent-soft"><Check size={15} aria-hidden="true" /><span>{s.komplett}</span></p>
              ) : (
                <div className="mt-auto">
                  {fehlen.length < set.teile.length && <p className="mb-2 text-xs text-white/65">{s.schonTeil(set.teile.length - fehlen.length, set.teile.length)}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="flex items-baseline gap-2">
                      <KronkorkenBetrag wert={preis} size={20} className="font-display text-2xl font-extrabold text-white" />
                      <span className="text-xs text-white/45 line-through">{s.einzeln(formatKk(voll, lang))}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Button disabled={fehlt > 0 || zu} onClick={() => onKauf(set)}>{stand === null ? t.kk.anmeldenKauf : s.kaufen}</Button>
                      {zu ? <span className="text-xs font-semibold text-white/60">{t.saisonZu}</span>
                        : fehlt > 0 && <span className="text-xs font-semibold text-white/60 tabular-nums">{t.kk.fehlen(formatKk(fehlt, lang))}</span>}
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * @param {object} props
 * @param {object|null} props.konto         angemeldetes Konto (useKonto) oder null
 * @param {number|null} props.stand         eigener Stand (null ohne Anmeldung)
 * @param {object|null} props.daten         GET /api/konto/kronkorken (heute, verlauf) oder null
 * @param {object} props.regeln             katalog.kronkorken.regeln
 * @param {object[]} props.gruppen          Artikel mit Kronkorken-Preis nach Spiel (utils/laden.js nachSpiel)
 * @param {object[]} props.wunschArtikel    Kronkorken-Artikel auf der Wunschliste
 * @param {object} props.balken             gemeinsame Angaben für LadenBalken (lang, t, besitz, wunsch, onWunsch, onAnprobe)
 * @param {(a: object) => void} props.onKauf
 * @param {object} [props.spiele]           katalog.spiele
 * @param {Record<string, string>} props.spielNamen
 * @param {Record<string, string>} props.artikelNamen
 * @param {(a: object) => void} [props.onKaufGeld]  dasselbe Stück für Geld (Stücke mit zwei Preisen, Runde 53)
 * @param {object[]} [props.sets]            katalog.sets mit ihren Artikeln (artikel)
 * @param {(set: object) => void} [props.onSetKauf]
 */
export default function LadenKronkorken({ konto, stand, daten, regeln, gruppen, wunschArtikel, balken, onKauf, onKaufGeld, spiele, spielNamen, artikelNamen, sets = [], onSetKauf }) {
  const { lang, t } = balken;
  const kk = t.kk;
  return (
    <div className="space-y-5">
      <section aria-labelledby="kk-stand" className="grid overflow-hidden rounded-lg border border-line bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {/* Links: eigener Stand (oder die Einladung zum Anmelden) */}
        <div className="p-5 sm:p-6">
          {konto ? (
            <>
              <h2 id="kk-stand" className="text-xs font-bold uppercase tracking-wider text-white/55">{kk.deinStand}</h2>
              <p className="mt-3 flex items-center gap-3">
                <KronkorkenIcon size={52} />
                <span className="font-display text-5xl font-extrabold tabular-nums text-white">{formatKk(stand ?? 0, lang)}</span>
              </p>
              {daten?.heute && (
                <div className="mt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/55">{kk.heute}</h3>
                  <ul className="mt-1 divide-y divide-white/5">
                    <HeuteZeile titel={kk.heuteSpielen} wert={daten.heute.xp} lang={lang} t={t} />
                    <HeuteZeile titel={kk.heuteZeit} wert={daten.heute.zeit} lang={lang} t={t} />
                    {daten.heute.trinkgeld && <HeuteZeile titel={kk.heuteTrinkgeld} wert={daten.heute.trinkgeld} lang={lang} t={t} />}
                  </ul>
                </div>
              )}
              <div className="mt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white/55">{kk.zuletzt}</h3>
                <div className="mt-1">
                  <KronkorkenVerlauf verlauf={daten?.verlauf || []} spielNamen={spielNamen} artikelNamen={artikelNamen} lang={lang} t={t} max={4} />
                </div>
                <Link to="/profile" className="mt-2 inline-block text-xs font-semibold text-accent-soft hover:text-white transition-colors">{kk.zumProfil}</Link>
              </div>
            </>
          ) : (
            <>
              <KronkorkenIcon size={52} />
              <h2 id="kk-stand" className="mt-4 font-display text-2xl font-bold text-white">{kk.abgemeldetTitel}</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">{kk.abgemeldetText}</p>
              <Button className="mt-5" onClick={oeffneAnmeldung}>{kk.anmelden}</Button>
            </>
          )}
        </div>

        {/* Rechts: wie man an Kronkorken kommt — mit den Zahlen, die der Server gerade anwendet */}
        <div className="border-t border-line bg-black/20 p-5 sm:p-6 lg:border-l lg:border-t-0">
          <h2 className="font-display text-lg font-bold text-white">{kk.soTitel}</h2>
          {regeln && (
            <ul className="mt-4 space-y-4">
              {WEGE.map(({ key, icon: Icon }) => (
                <li key={key} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-white/[0.04] text-accent-soft" aria-hidden="true"><Icon size={17} /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">{kk.wege[key].titel}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/65">{kk.wege[key].text(regeln)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-white/55">
            {kk.kleingedruckt.vor}
            <Link to="/agb" className="text-accent-soft underline-offset-2 hover:text-white hover:underline">{kk.kleingedruckt.agb}</Link>
            {kk.kleingedruckt.nach}
          </p>
        </div>
      </section>

      {/* Was es für Kronkorken gibt — je Spiel ein Balken wie bei den Designs */}
      <div>
        <div className="mb-3 mt-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <KronkorkenIcon size={20} /> <span>{kk.angebotTitel}</span>
          </h2>
          {gruppen.length > 0 && <p className="text-xs text-white/55">{kk.angebotText}</p>}
        </div>
        {sets.length > 0 && <SetListe sets={sets} besitz={balken.besitz} stand={stand} lang={lang} t={t} onKauf={onSetKauf} />}
        {gruppen.length === 0 ? (
          <p className="text-sm text-white/55">{kk.angebotLeer}</p>
        ) : (
          <div className="space-y-4">
            {wunschArtikel.length > 0 && (
              <LadenBalken gruppe={{ spiel: "wunschliste", info: { name: { de: t.wunschTitel, en: t.wunschTitel }, pfad: null, wo: null }, artikel: wunschArtikel }}
                spiele={spiele} {...balken} onKauf={onKauf} onKaufAndere={onKaufGeld} waehrung="kk" stand={stand} idPrefix="kronkorken" />
            )}
            {gruppen.map((g) => (
              <LadenBalken key={g.spiel} gruppe={g} farbe={kartenFarbe(g.spiel)} {...balken} onKauf={onKauf} onKaufAndere={onKaufGeld} waehrung="kk" stand={stand} idPrefix="kronkorken" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

