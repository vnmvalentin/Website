// pages/Website/Laden.jsx — /laden: der Laden. Oben das Premium-Abo für Streamer mit allem, was es freischaltet
// (Abschluss und Verwaltung: components/AboPanel.jsx), darunter seit 27.11.2026 der VIP-Pass des Partykellers
// (VipAbschnitt, dasselbe AboPanel mit plan="vip") und die Designs für die Spiele (Katalog in
// Backend/laden/katalog.js). Unterstützen und die Dankesliste haben ihre eigene Seite (/unterstuetzen,
// Unterstuetzen.jsx). Gibt es erst, wenn verkauft werden darf (config/legal.js → salesVisible), vorher 404 wie /abo.
// Seit 02.12.2026 „Warenkorb only“ (Runde 61, Nutzer: „übersichtlicher“): Ein Design für Geld hat genau einen Weg —
// „In den Warenkorb“, bezahlt wird in der Kasse (LadenWarenkorb.jsx), auch ein einzelnes. Den Einzelkauf mit eigenem
// Fenster gibt es nicht mehr (der Server lehnt ihn ab). Nicht im Warenkorb: Abos (laufen monatlich über AboPanel),
// verschenkte Pässe (eigenes Fenster — andere Zustimmung und eine Prüfung je Empfänger) und alles für Kronkorken
// (sofort, ohne Bezahlseite). Der Knopf „Warenkorb“ steht immer neben den Reitern, auch leer.
//
// Seit 20.11.2026 mit mehr Wirkung: oben ein Kopf mit einer Collage aus echten Designs je Spiel (LadenKopf), jedes Spiel in
// seiner Farbe (config/uebersichtLook.js), wie auf den Übersichten. Ein Menü über dem Abo und Knöpfe im Kopf gab es kurz —
// der Nutzer wollte beides nicht (Abo und Designs stehen direkt darunter).
//
// Seit 29.11.2026 drei Reiter unter dem Kopf (LadenReiter, Wunsch „Shop komplett aufwerten und neuen Tab“): Kronkorken
// (die Währung der Website, LadenKronkorken.jsx), Designs (für Geld) und Abo & VIP-Pass (seit dem Abend des 29.11. als erster
// Reiter und ohne Adresse offen). Der Reiter
// folgt der Adresse (#kronkorken, #designs…, #abo, #vip), die alten Sprungziele gelten weiter. Jeder Reiter zeigt in einer
// zweiten Zeile, was dahinter liegt (Stand, Zahl und Preis der Designs, Preis der Abos) — das Abo geht so nicht unter.
import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BookMarked, Check, ChevronDown, CircleDot, Flag, Gem, Gift, ImagePlus, LayoutGrid, Palette, Plane, ShieldCheck, ShoppingCart, Sparkles, Timer, TrainFront, Trophy, Type } from "lucide-react";
import SEO from "../../components/SEO";
import { Page, Button, TwitchLoginButton } from "../../components/ui";
import LadenBalken from "./LadenBalken.jsx";
import LadenAnprobe from "./LadenAnprobe.jsx";
import LadenKronkorken from "./LadenKronkorken.jsx";
import { KronkorkenIcon } from "../../components/Kronkorken.jsx";
import { formatKk, kkText } from "../../config/kronkorken.js";
import AboPanel from "../../components/AboPanel";
import { TwitchAuthContext } from "../../components/TwitchAuthContext";
import NotFound from "./NotFound";
import { salesVisible } from "../../config/legal";
import { useLanguage } from "../../i18n/language.js";
import { useKonto, oeffneAnmeldung, setzeKronkorken } from "../../utils/konto.js";
import { nachSpiel, setzeWunsch, euro, fuerGeld, fuerKronkorken, kaufeMitKronkorken, kaufeSet, setPreis, holeKronkorken, ladenReiter, LADEN_NEU_EREIGNIS } from "../../utils/laden.js";
import { bestaetige, melde } from "../../utils/rueckfrage.js";
import { kartenFarbe } from "../../config/uebersichtLook.js";
import { PREMIUM_PRICE, VIP_INCLUDES, VIP_INCLUDES_EN, VIP_PRICE } from "../../utils/billingApi";
import { LADEN_TEXTE } from "./ladenTexte.js";
import { useLaden } from "./useLaden.js";
import { KaufHinweis } from "./ladenKauf.jsx";
import { WarenkorbLeiste, WarenkorbFenster, GeschenkPassFenster } from "./LadenWarenkorb.jsx";
import { useWarenkorb, legeInKorb, nimmAusKorb } from "../../utils/warenkorb.js";

// Symbole in der Reihenfolge von LADEN_TEXTE.abo.szenen / .extras
const SZENEN_SYMBOLE = [TrainFront, Flag, Plane, CircleDot];
const EXTRA_SYMBOLE = [ImagePlus, Type, Timer, Type, Trophy, BookMarked, ShieldCheck, LayoutGrid];

export default function Laden() {
  if (!salesVisible()) return <NotFound />;
  return <LadenSeite />;
}

function LadenSeite() {
  const { lang } = useLanguage({ supported: LADEN_TEXTE.langs });
  const t = LADEN_TEXTE.dict(lang);
  const { konto } = useKonto();
  // Kronkorken: Stand aus dem Konto (zieht nach jedem Kauf und neuen XP nach), null ohne Anmeldung
  const stand = konto ? (Number.isFinite(konto.kronkorken) ? konto.kronkorken : 0) : null;
  const [anprobe, setAnprobe] = useState(null); // Design im Fenster „Anprobieren“
  const [kkDaten, setKkDaten] = useState(null); // GET /api/konto/kronkorken: heute, verlauf
  const [kkRunde, setKkRunde] = useState(0); // nach einem Kauf neu laden
  const { katalog, mein, setMein, hinweis } = useLaden(konto?.id || null);

  const verfuegbar = katalog?.verfuegbar !== false;
  const artikel = useMemo(() => katalog?.artikel || [], [katalog]);
  const geld = fuerGeld(artikel);
  const furKk = fuerKronkorken(artikel);
  const gruppen = nachSpiel(geld, katalog?.spiele);
  const gruppenKk = nachSpiel(furKk, katalog?.spiele);
  const besitz = mein?.besitz || [];
  const wunsch = mein?.wunsch || [];
  const wunschArtikel = wunsch.map((id) => geld.find((a) => a.id === id)).filter(Boolean);
  const wunschKk = wunsch.map((id) => furKk.find((a) => a.id === id)).filter(Boolean);

  // Reiter (seit 29.11.2026): Abo & VIP-Pass, Kronkorken, Designs. Welcher offen ist, steht in der Adresse — so führen
  // die alten Sprungziele (#abo, #vip, #designs, #designs-<spiel> aus dem Reiter „Shop“ und den Spielen) weiter an die
  // richtige Stelle. Ein Spiel, das es nur für Kronkorken gibt, öffnet unter #designs-<spiel> den Reiter Kronkorken.
  const { hash, search, state: navState } = useLocation();
  const navigate = useNavigate();
  const ziel = hash.slice(1);
  const { reiter, scrollZiel } = ladenReiter(ziel, gruppen.map((g) => g.spiel), gruppenKk.map((g) => g.spiel));
  const waehleReiter = (r) => navigate({ hash: `#${r}`, search }, { replace: true, state: { ohneScroll: true } });

  // Sprungziele: der Inhalt scrollt in <main>, und die Designs stehen erst nach dem Katalog da — deshalb selbst
  // hinscrollen, auch wenn sich auf der offenen Seite nur das Sprungziel ändert. Ein Klick auf einen Reiter scrollt nicht.
  const anzahlArtikel = artikel.length;
  useEffect(() => {
    if (!scrollZiel || navState?.ohneScroll) return;
    if ((scrollZiel.startsWith("designs") || scrollZiel.startsWith("kronkorken-")) && !anzahlArtikel) return;
    const el = document.getElementById(scrollZiel)
      || (scrollZiel.startsWith("designs-") ? document.getElementById("designs") : null)
      || (scrollZiel.startsWith("kronkorken-") ? document.getElementById("kronkorken") : null);
    el?.scrollIntoView({ block: "start" });
  }, [scrollZiel, anzahlArtikel, navState]);

  // Kronkorken: heute Gesammeltes und Verlauf (nur angemeldet, nur im Reiter)
  useEffect(() => {
    if (!konto?.id || reiter !== "kronkorken") return undefined;
    let alive = true;
    holeKronkorken().then((d) => {
      if (!alive) return;
      setKkDaten(d);
      setzeKronkorken(d.stand);
    }).catch(() => {});
    return () => { alive = false; };
  }, [konto?.id, reiter, kkRunde]);

  // Warenkorb (Runde 60): liegt im Browser, geht also auch ohne Anmeldung — erst die Kasse braucht das Konto
  const korb = useWarenkorb();
  const [kasse, setKasse] = useState(null); // null | { geschenk: boolean }
  const [passGeschenk, setPassGeschenk] = useState(null); // Eintrag aus katalog.paesse
  const geschenke = katalog?.geschenke === true && verfuegbar;
  // (der leere Korb öffnet sich auch ohne Anmeldung — dort steht nur, wie man ihn füllt)
  const zurKasse = (geschenk = false) => (konto || korb.length === 0 ? setKasse({ geschenk }) : oeffneAnmeldung());
  const inDenKorb = (a, hinein) => {
    if (!hinein) { nimmAusKorb(a.id); return; }
    const r = legeInKorb(a.id);
    if (r === "voll") melde(t.korb.voll(katalog?.korbMax || 20), "fehler");
    else if (r === "ok") melde(t.korb.hinein(a.name[lang] || a.name.de), "ok", { dauerMs: 3000 });
  };
  // Aus dem Partykeller („Im Laden bezahlen“) führt /laden?korb=1 direkt in die Kasse
  const korbOffenWunsch = new URLSearchParams(search).has("korb");
  useEffect(() => {
    if (!korbOffenWunsch) return;
    setKasse({ geschenk: false });
    const p = new URLSearchParams(search);
    p.delete("korb");
    navigate({ search: p.toString() ? `?${p}` : "", hash }, { replace: true, state: { ohneScroll: true } });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur einmal beim Ankommen mit ?korb
  }, [korbOffenWunsch]);
  // Ein Design verschenken, das man selbst schon hat: in den Korb und gleich die Kasse mit „Verschenken“
  const verschenke = (a) => {
    if (!konto) { oeffneAnmeldung(); return; }
    if (legeInKorb(a.id) === "voll") { melde(t.korb.voll(katalog?.korbMax || 20), "fehler"); return; }
    setKasse({ geschenk: true });
  };
  const verschenkePass = (plan) => {
    if (!konto) { oeffneAnmeldung(); return; }
    setPassGeschenk((katalog?.paesse || []).find((p) => p.plan === plan) || null);
  };
  // Kauf mit Kronkorken: kein Geld, keine Bezahlseite — eine Rückfrage, dann gehört es dir („Neu im Inventar“ zeigt es)
  const kaufeKk = async (a) => {
    if (!konto) { oeffneAnmeldung(); return; }
    const name = a.name[lang] || a.name.de;
    const ok = await bestaetige({
      titel: t.kk.frageTitel,
      text: t.kk.frage(name, kkText(a.preisKk, lang), kkText(Math.max(0, (stand ?? 0) - a.preisKk), lang)),
      ja: t.kk.kaufen,
      nein: t.abbrechen,
    });
    if (!ok) return;
    try {
      const d = await kaufeMitKronkorken(a.id);
      setMein(d.mein);
      setzeKronkorken(d.kronkorken);
      setKkRunde((n) => n + 1);
      window.dispatchEvent(new Event(LADEN_NEU_EREIGNIS));
    } catch (e) {
      if (e.code === "zu-wenig") {
        if (Number.isFinite(e.data?.stand)) setzeKronkorken(e.data.stand);
        melde(t.kk.zuWenig, "fehler");
      } else {
        melde(t.kk.fehler, "fehler");
      }
    }
  };
  // Sets (Runde 53): nur das Fehlende, mit Rabatt, für Kronkorken — eine Rückfrage mit dem Preis für dich
  const artikelVon = useMemo(() => new Map(artikel.map((a) => [a.id, a])), [artikel]);
  const sets = useMemo(() => (katalog?.sets || []).filter((s) => s.teile.every((id) => artikelVon.has(id))).map((s) => ({ ...s, artikel: s.teile.map((id) => artikelVon.get(id)) })), [katalog, artikelVon]);
  const kaufeSetKk = async (s) => {
    if (!konto) { oeffneAnmeldung(); return; }
    const { preis } = setPreis(s, artikelVon, mein?.besitz || []);
    const name = s.name[lang] || s.name.de;
    const ok = await bestaetige({
      titel: t.sets.frageTitel,
      text: t.sets.frage(name, kkText(preis, lang), kkText(Math.max(0, (stand ?? 0) - preis), lang)),
      ja: t.sets.kaufen,
      nein: t.abbrechen,
    });
    if (!ok) return;
    try {
      const r = await kaufeSet(s.id);
      setMein(r.mein);
      setzeKronkorken(r.kronkorken);
      setKkRunde((n) => n + 1);
      window.dispatchEvent(new Event(LADEN_NEU_EREIGNIS));
    } catch (e) {
      if (e.code === "zu-wenig") {
        if (Number.isFinite(e.data?.stand)) setzeKronkorken(e.data.stand);
        melde(t.kk.zuWenig, "fehler");
      } else {
        melde(t.sets.fehler, "fehler");
      }
    }
  };
  // Wunschliste: hängt am Konto. Sofort zeigen, dann den Stand vom Server übernehmen; bei einem Fehler zurück.
  const wuensche = (a, an) => {
    if (!konto) { oeffneAnmeldung(); return; }
    const vorher = mein;
    setMein((m) => (m ? { ...m, wunsch: an ? [...(m.wunsch || []), a.id] : (m.wunsch || []).filter((id) => id !== a.id) } : m));
    setzeWunsch(a.id, an).then(setMein).catch(() => setMein(vorher));
  };
  const balken = { lang, t, besitz, wunsch, verfuegbar, onWunsch: wuensche, onAnprobe: setAnprobe, korb, onKorb: inDenKorb, onKasse: () => zurKasse(false), onSchenk: geschenke ? verschenke : undefined };
  const korbArtikel = korb.map((id) => artikelVon.get(id)).filter(Boolean);
  const korbSumme = korbArtikel.reduce((n, a) => n + (a.preisCent || 0), 0);
  const passAngebot = (plan) => (geschenke ? (katalog?.paesse || []).find((p) => p.plan === plan) : null);
  const ab = geld.length ? euro(Math.min(...geld.map((a) => a.preisCent)), lang) : null;

  // Namen für den Verlauf der Kronkorken: Spiele aus dem Konto und dem Katalog, Artikel aus dem Katalog
  const spielNamen = useMemo(() => {
    const n = {};
    for (const s of konto?.spiele || []) n[s.spiel] = s.name || s.spiel;
    for (const [id, s] of Object.entries(katalog?.spiele || {})) n[id] = s.name?.[lang] || s.name?.de || n[id] || id;
    return n;
  }, [konto?.spiele, katalog?.spiele, lang]);
  // (Sets stehen im Verlauf mit ihrer eigenen ID)
  const artikelNamen = useMemo(() => Object.fromEntries([...artikel, ...(katalog?.sets || [])].map((a) => [a.id, a.name?.[lang] || a.name?.de || a.id])), [artikel, katalog, lang]);

  return (
    <Page width="wide" className="py-6 md:py-10">
      <SEO title={t.metaTitel} description={t.metaBeschreibung} path="/laden" lang={lang} />
      <LadenKopf t={t} ab={ab} gruppen={[...gruppenKk, ...gruppen]} lang={lang} />

      <KaufHinweis hinweis={hinweis} t={t} />

      <LadenReiter t={t} lang={lang} reiter={reiter} onWaehle={waehleReiter} stand={stand} anzahl={geld.length} ab={ab}
        korbZahl={korbArtikel.length} korbSumme={korbSumme} onKorb={() => zurKasse(false)} />

      <div role="tabpanel" id={`laden-panel-${reiter}`} aria-labelledby={`laden-tab-${reiter}`} className="pt-5">
        {reiter === "kronkorken" && (
          <div id="kronkorken" className="scroll-mt-20">
            <LadenKronkorken konto={konto} stand={stand} daten={kkDaten} regeln={katalog?.kronkorken?.regeln || null}
              gruppen={gruppenKk} wunschArtikel={wunschKk} balken={balken} onKauf={kaufeKk} onKaufGeld={(a) => inDenKorb(a, true)} spiele={katalog?.spiele}
              spielNamen={spielNamen} artikelNamen={artikelNamen} sets={sets} onSetKauf={kaufeSetKk} />
          </div>
        )}

        {reiter === "abo" && (
          <div className="space-y-5">
            {/* (aufgeklappt nur über das Sprungziel #abo von außen — ein Klick auf den Reiter setzt auch #abo, lässt aber
                beide Kästen zu) */}
            <AboAbschnitt t={t} lang={lang} aufgeklappt={ziel === "abo" && !navState?.ohneScroll} onSchenk={passAngebot("premium") ? () => verschenkePass("premium") : null} />
            {/* (kommt man von der Bezahlseite des Passes zurück — ?vip=… —, ist er gleich offen: dort steht, ob er angekommen ist) */}
            <VipAbschnitt t={t} lang={lang} aufgeklappt={ziel === "vip" || new URLSearchParams(search).has("vip")} onSchenk={passAngebot("vip") ? () => verschenkePass("vip") : null} />
          </div>
        )}

        {/* Designs je Spiel: wohin „Spiel öffnen“ führt und wo man sie auswählt, kommt vom Server (katalog.js SPIEL_INFO).
            Sprungziel #designs — die Hinweise in den Spielen führen auf den Laden. */}
        {reiter === "designs" && (
          <div id="designs" className="scroll-mt-20">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
              <h2 className="font-display text-lg font-bold text-white">{t.designsTitel}</h2>
              {geld.length > 0 && <p className="text-xs text-white/55">{t.designsText}</p>}
            </div>
            {geld.length === 0 ? (
              <p className="text-sm text-white/55">{t.designsLeer}</p>
            ) : (
              // Je Spiel ein Balken, untereinander (LadenBalken.jsx)
              <div className="space-y-4">
                {wunschArtikel.length > 0 && (
                  <LadenBalken gruppe={{ spiel: "wunschliste", info: { name: { de: t.wunschTitel, en: t.wunschTitel }, pfad: null, wo: null }, artikel: wunschArtikel }}
                    spiele={katalog?.spiele} {...balken} onKaufAndere={kaufeKk} />
                )}
                {gruppen.map((g) => <LadenBalken key={g.spiel} gruppe={g} farbe={kartenFarbe(g.spiel)} {...balken} onKaufAndere={kaufeKk} />)}
              </div>
            )}
          </div>
        )}
      </div>

      <LadenAnprobe artikel={anprobe} onClose={() => setAnprobe(null)} t={t} lang={lang}
        footer={anprobe && !besitz.includes(anprobe.id) ? (
          <>
            <Button variant="ghost" onClick={() => setAnprobe(null)}>{t.abbrechen}</Button>
            {reiter === "kronkorken" && anprobe.preisKk ? (
              <Button disabled={stand !== null && stand < anprobe.preisKk} onClick={() => { const a = anprobe; setAnprobe(null); kaufeKk(a); }}>{t.kk.kaufen}</Button>
            ) : korb.includes(anprobe.id) ? (
              <Button icon={ShoppingCart} onClick={() => { setAnprobe(null); zurKasse(false); }}>{t.korb.oeffnen}</Button>
            ) : (
              <Button icon={ShoppingCart} disabled={!verfuegbar || (anprobe.saison && anprobe.saison.offen === false)} onClick={() => { const a = anprobe; setAnprobe(null); inDenKorb(a, true); }}>{t.korb.inDenKorb}</Button>
            )}
          </>
        ) : null} />
      {/* Warenkorb: Knopf neben den Reitern (immer), Leiste unten auf der Seite, solange etwas darin liegt; die Kasse und
          das Pass-Geschenk als Fenster */}
      <WarenkorbLeiste artikel={korbArtikel} t={t} lang={lang} onOeffne={() => zurKasse(false)} />
      <WarenkorbFenster offen={Boolean(kasse)} alsGeschenk={kasse?.geschenk === true} onClose={() => setKasse(null)} korb={korb} artikelVon={artikelVon}
        spiele={katalog?.spiele} besitz={besitz} geschenke={geschenke} t={t} lang={lang} returnPath="/laden"
        onZuDenDesigns={() => { setKasse(null); waehleReiter("designs"); }} />
      <GeschenkPassFenster angebot={passGeschenk} onClose={() => setPassGeschenk(null)} t={t} lang={lang} returnPath="/laden" />
    </Page>
  );
}

// Reihenfolge seit 29.11.2026 (Nutzer): Abo & VIP-Pass zuerst (ohne Sprungziel offen, beide Kästen zugeklappt), dann
// Kronkorken, dann Designs
const REITER = [
  { id: "abo", icon: Sparkles },
  { id: "kronkorken", icon: null },
  { id: "designs", icon: Palette },
];

/**
 * Reiter des Ladens. Seit 02.12.2026 als drei große Felder statt einer Zeile mit Unterstrich (Nutzer: „die 3 Reiter
 * besser hervorheben“ — man übersah, dass der Laden drei Bereiche hat): Jedes Feld nennt den Bereich und in einer zweiten
 * Zeile, was dahinter liegt (eigener Stand, Zahl und Preis der Designs, Preis der Abos); das offene ist ganz türkis.
 * Am Handy stehen die Felder untereinander, Name links, Angabe rechts. Pfeiltasten wechseln (auch auf/ab).
 * Rechts daneben, bewusst KEIN Reiter: der Warenkorb mit Zahl und Summe — immer da, auch leer.
 */
const REITER_AN = "border-accent bg-accent text-on-accent";
const REITER_AUS = "border-line bg-surface text-white hover:border-white/30 hover:bg-surface-raised";

function LadenReiter({ t, lang, reiter, onWaehle, stand, anzahl, ab, korbZahl, korbSumme, onKorb }) {
  const unter = {
    kronkorken: stand !== null ? t.reiter.kronkorken.stand(formatKk(stand, lang)) : t.reiter.kronkorken.sammeln,
    designs: anzahl && ab ? t.reiter.designs.ab(anzahl, ab) : t.reiter.designs.leer,
    abo: t.reiter.abo.ab(PREMIUM_PRICE),
  };
  const taste = (e) => {
    const schritt = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const i = REITER.findIndex((r) => r.id === reiter);
    const ziel = schritt ? (i + schritt + REITER.length) % REITER.length : e.key === "Home" ? 0 : e.key === "End" ? REITER.length - 1 : -1;
    if (ziel < 0) return;
    e.preventDefault();
    const neu = REITER[ziel].id;
    onWaehle(neu);
    requestAnimationFrame(() => document.getElementById(`laden-tab-${neu}`)?.focus());
  };
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
      <div role="tablist" aria-label={t.reiterAria} onKeyDown={taste} className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
        {REITER.map(({ id, icon: Icon }) => {
          const aktiv = id === reiter;
          return (
            <button key={id} type="button" role="tab" id={`laden-tab-${id}`} aria-controls={`laden-panel-${id}`} aria-selected={aktiv}
              tabIndex={aktiv ? 0 : -1} onClick={() => onWaehle(id)}
              className={`flex min-w-0 items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft sm:py-4 ${aktiv ? REITER_AN : REITER_AUS}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${aktiv ? "bg-on-accent text-accent" : "bg-white/[0.06] text-accent-soft"}`} aria-hidden="true">
                {Icon ? <Icon size={20} /> : <KronkorkenIcon size={22} className="text-accent" />}
              </span>
              {/* Handy: Name links, Angabe rechts in einer Zeile; ab sm untereinander */}
              <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3 sm:flex-col sm:items-start sm:justify-start sm:gap-0.5">
                {/* der Name darf umbrechen: „Subscription & VIP pass“ passt weder am Handy noch bei 768 px in eine Zeile */}
                <span className="min-w-0 font-display text-lg font-extrabold leading-tight sm:max-w-full sm:text-xl">{t.reiter[id].titel}</span>
                <span className={`shrink-0 text-xs font-semibold tabular-nums sm:max-w-full sm:shrink sm:text-sm ${aktiv ? "opacity-80" : "text-white/60"}`}>{unter[id]}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" onClick={onKorb} aria-label={t.korb.knopfAria(korbZahl)}
        className={`flex shrink-0 items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft lg:w-52 ${korbZahl ? "border-accent" : "border-line"}`}>
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-white" aria-hidden="true">
          <ShoppingCart size={20} />
          {korbZahl > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold tabular-nums text-on-accent">{korbZahl}</span>}
        </span>
        <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3 lg:flex-col lg:items-start lg:justify-start lg:gap-0.5">
          <span className="font-display text-lg font-extrabold leading-tight text-white">{t.korb.titel}</span>
          <span className="text-xs font-semibold tabular-nums text-white/60 sm:text-sm">{korbZahl ? `${t.korb.anzahl(korbZahl)} · ${euro(korbSumme, lang)}` : t.korb.leerKurz}</span>
        </span>
      </button>
    </div>
  );
}

/** Collage-Lagen der Designs im Kopf (höchstens vier, je Spiel eins) */
const COLLAGE = [
  { left: "0%", top: "6%", transform: "rotate(-5deg)" },
  { right: "2%", top: "0%", transform: "rotate(4deg)" },
  { left: "10%", bottom: "0%", transform: "rotate(3deg)" },
  { right: "0%", bottom: "8%", transform: "rotate(-3deg)" },
];

/** Kopf des Ladens: große Überschrift mit dem kleinsten Preis aus dem Katalog, rechts je Spiel ein echtes Design */
function LadenKopf({ t, ab, gruppen, lang }) {
  const bilder = gruppen
    .map((g) => ({ spiel: g.spiel, farbe: kartenFarbe(g.spiel), bild: g.artikel.find((a) => a.bild)?.bild, name: g.info.name?.[lang] || g.info.name?.de }))
    .filter((x) => x.bild)
    .slice(0, COLLAGE.length);
  return (
    <header className="relative overflow-hidden rounded-lg border border-line bg-surface mb-4">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-center gap-8 lg:gap-10 px-5 py-9 md:px-10 md:py-12">
        <div className="min-w-0">
          <h1 className="font-display font-extrabold tracking-tight text-white text-4xl md:text-5xl xl:text-6xl leading-[1.02] text-balance">
            {t.heldTitel} <span className="text-accent-2">{ab ? t.heldAkzentAb(ab) : t.heldAkzent}</span>
          </h1>
          <p className="mt-4 md:mt-5 text-base md:text-lg text-white/75 max-w-xl leading-relaxed">{t.einleitung}</p>
        </div>
        {bilder.length > 0 && (
          // Reine Dekoration aus echten Designs — die Designs selbst stehen unten mit Namen und Preis
          <div className="relative hidden sm:block h-72 lg:h-80" aria-hidden="true">
            {bilder.map((b, i) => (
              <span key={b.spiel} className="absolute w-[47%] aspect-[4/3] overflow-hidden rounded-lg border-4 bg-black shadow-2xl shadow-black/50"
                style={{ ...COLLAGE[i], borderColor: b.farbe || "var(--color-accent)" }}>
                <img src={b.bild} alt="" draggable={false} className="h-full w-full object-cover" />
                <span className="absolute left-0 bottom-0 rounded-tr-md px-2 py-1 text-xs font-bold text-[#14110a]" style={{ background: b.farbe || "var(--color-accent)" }}>{b.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

/** Eine Zeile der ausführlichen Abo-Liste: Symbol, Name, ein Satz dazu */
function AboPunkt({ icon: Icon, titel, text }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex items-center justify-center w-8 h-8 rounded-md bg-accent/10 border border-accent/25 text-accent-soft shrink-0" aria-hidden="true"><Icon size={16} /></span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{titel}</span>
        <span className="block mt-0.5 text-xs text-white/60 leading-relaxed">{text}</span>
      </span>
    </li>
  );
}

/**
 * Das Abo im Laden: eine schmale Zeile (Name, ein Satz, Preis), die sich aufklappen lässt. Aufgeklappt links
 * ausführlich, was es freischaltet, rechts Bedingungen und der eigene Stand. Zugeklappt, damit die Designs gleich
 * darunter beginnen; das Sprungziel #abo (Reiter „Shop“) klappt es auf.
 * Das Abo hängt am Twitch-Konto (Backend/billing) — ohne Twitch-Anmeldung steht rechts der Anmelde-Knopf.
 */
function AboAbschnitt({ t, lang, aufgeklappt, onSchenk = null }) {
  const { user } = useContext(TwitchAuthContext);
  const [offen, setOffen] = useState(aufgeklappt);
  useEffect(() => { if (aufgeklappt) setOffen(true); }, [aufgeklappt]);
  const a = t.abo;
  const gruppenTitel = "text-xs font-bold uppercase tracking-wider text-white/55";
  return (
    // Farbig und mit leuchtendem Rand (ausdrücklicher Nutzerwunsch 18.11.2026: das Abo ging im Laden unter) — mit dem
    // VIP-Pass darunter die einzigen Stellen im Laden mit Schein; die Balken der Spiele bleiben ruhig, damit es das Auge
    // hierher zieht.
    <section id="abo" aria-labelledby="laden-abo" className="scroll-mt-20 rounded-lg border border-accent bg-[color-mix(in_srgb,var(--color-accent)_9%,var(--color-surface))] overflow-hidden shadow-[0_0_0_1px_var(--color-accent),0_0_34px_-6px_var(--color-accent)]">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-6">
        <span className="flex items-center justify-center w-11 h-11 rounded-md bg-accent text-on-accent shrink-0" aria-hidden="true"><Sparkles size={22} /></span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="mb-1 inline-block rounded-sm bg-accent/20 px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em] text-accent-soft">{a.marke}</p>
          <h2 id="laden-abo" className="font-display text-lg font-bold text-white sm:text-xl">{a.titel}</h2>
          <p className="mt-0.5 text-sm text-white/75">{a.kurz}</p>
        </div>
        <p className="font-display text-2xl font-bold text-white tabular-nums whitespace-nowrap">
          {PREMIUM_PRICE} <span className="text-xs font-semibold text-white/60">{a.proMonat}</span>
        </p>
        <Button variant={offen ? "secondary" : "primary"} aria-expanded={offen} aria-controls="laden-abo-inhalt" onClick={() => setOffen((v) => !v)}>
          {offen ? a.zuklappen : a.aufklappen}
          <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${offen ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {offen && (
      <div id="laden-abo-inhalt" className="border-t border-accent/40 bg-surface grid md:grid-cols-[1fr_minmax(0,22rem)]">
      <div className="p-5 sm:p-6">
        <p className="text-sm text-white/65 leading-relaxed max-w-xl">{a.text}</p>

        <h3 className={`mt-6 ${gruppenTitel}`}>{a.szenenTitel}</h3>
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-4">
          {a.szenen.map((p, i) => <AboPunkt key={p.titel} icon={SZENEN_SYMBOLE[i] || Sparkles} titel={p.titel} text={p.text} />)}
        </ul>

        <h3 className={`mt-6 ${gruppenTitel}`}>{a.extrasTitel}</h3>
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-4">
          {a.extras.map((p, i) => <AboPunkt key={p.titel} icon={EXTRA_SYMBOLE[i] || Sparkles} titel={p.titel} text={p.text} />)}
        </ul>

        <Link to="/twitch-tools" className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-soft hover:text-white transition-colors">
          {a.zuDenTools} <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="p-5 sm:p-6 bg-black/25 border-t md:border-t-0 md:border-l border-line">
        <ul className="space-y-2">
          {a.fakten.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-sm text-white/80">
              <Check size={15} className="text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" /> {f}
            </li>
          ))}
        </ul>
        <div className="mt-5 pt-5 border-t border-line">
          {user ? (
            <>
              <p className={`mb-2 ${gruppenTitel}`}>{a.deinAbo}</p>
              <AboPanel returnPath="/laden" lang={lang === "en" ? "en" : "de"} />
            </>
          ) : (
            <>
              <p className="text-sm text-white/70">{a.twitchNoetig}</p>
              <TwitchLoginButton className="mt-4" />
            </>
          )}
        </div>
        {onSchenk && <PassSchenken t={t} onSchenk={onSchenk} />}
      </div>
      </div>
      )}
    </section>
  );
}

/** Unter dem eigenen Stand eines Passes: ihn jemand anderem für eine feste Zeit schenken (Runde 60, LadenWarenkorb.jsx) */
function PassSchenken({ t, onSchenk }) {
  return (
    <div className="mt-5 pt-5 border-t border-line">
      <p className="text-sm text-white/70">{t.geschenk.passText}</p>
      <Button variant="secondary" icon={Gift} className="mt-3" onClick={onSchenk}>{t.geschenk.knopf}</Button>
    </div>
  );
}

/**
 * Der VIP-Pass des Partykellers (seit 27.11.2026, Nutzer: „das Abo auch in den Shop unter das Premium-Abo für Streamer,
 * mit Hinweis für den Partykeller“): gebaut wie das Abo darüber, in der Farbe des Partykellers statt in Türkis. Zuerst
 * ruhig ohne Rand und Schein; am selben Tag vom Nutzer gewünscht: „auch umranden und farblich mehr hervorheben wie das
 * andere“ — seitdem Rand, getönte Fläche und Schein wie beim Abo (CLAUDE.md 4d: die beiden Abo-Kästen im Laden).
 * Sprungziel #vip; nach der Rückkehr von der Bezahlseite (?vip=ok) ist er offen, damit man den Stand sieht.
 */
function VipAbschnitt({ t, lang, aufgeklappt, onSchenk = null }) {
  const { user } = useContext(TwitchAuthContext);
  const [offen, setOffen] = useState(aufgeklappt);
  useEffect(() => { if (aufgeklappt) setOffen(true); }, [aufgeklappt]);
  const v = t.vip;
  const farbe = kartenFarbe("partykeller") || "var(--color-accent)";
  const punkte = lang === "en" ? VIP_INCLUDES_EN : VIP_INCLUDES;
  const gruppenTitel = "text-xs font-bold uppercase tracking-wider text-white/55";
  return (
    <section
      id="vip"
      aria-labelledby="laden-vip"
      className="scroll-mt-20 rounded-lg border overflow-hidden"
      style={{ borderColor: farbe, background: `color-mix(in srgb, ${farbe} 9%, var(--color-surface))`, boxShadow: `0 0 0 1px ${farbe}, 0 0 34px -6px ${farbe}` }}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-6">
        <span className="flex items-center justify-center w-11 h-11 rounded-md text-[#14110a] shrink-0" style={{ background: farbe }} aria-hidden="true"><Gem size={22} /></span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="mb-1 inline-block rounded-sm px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.12em] text-[#14110a]" style={{ background: farbe }}>{v.marke}</p>
          <h2 id="laden-vip" className="font-display text-lg font-bold text-white sm:text-xl">{v.titel}</h2>
          <p className="mt-0.5 text-sm text-white/75">{v.kurz}</p>
        </div>
        <p className="font-display text-2xl font-bold text-white tabular-nums whitespace-nowrap">
          {VIP_PRICE} <span className="text-xs font-semibold text-white/60">{t.abo.proMonat}</span>
        </p>
        {/* zugeklappt gefüllt in der Farbe des Kellers (wie der türkise Knopf beim Abo), aufgeklappt ruhig */}
        <Button
          variant="secondary"
          aria-expanded={offen}
          aria-controls="laden-vip-inhalt"
          onClick={() => setOffen((x) => !x)}
          className={offen ? "" : "hover:brightness-110"}
          style={offen ? undefined : { background: farbe, borderColor: farbe, color: "#14110a" }}
        >
          {offen ? t.abo.zuklappen : t.abo.aufklappen}
          <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${offen ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {offen && (
        <div id="laden-vip-inhalt" className="border-t bg-surface grid md:grid-cols-[1fr_minmax(0,22rem)]" style={{ borderColor: `color-mix(in srgb, ${farbe} 40%, transparent)` }}>
          <div className="p-5 sm:p-6">
            <p className="text-sm text-white/65 leading-relaxed max-w-xl">{v.hinweis}</p>
            <h3 className={`mt-6 ${gruppenTitel}`}>{v.listeTitel}</h3>
            <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {punkte.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm text-white/80">
                  <Check size={15} className="text-accent-soft shrink-0 mt-0.5" aria-hidden="true" /> {p}
                </li>
              ))}
            </ul>
            <Link to="/partykeller" className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-soft hover:text-white transition-colors">
              {v.zumKeller} <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="p-5 sm:p-6 bg-black/25 border-t md:border-t-0 md:border-l border-line">
            <ul className="space-y-2">
              {v.fakten.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-white/80">
                  <Check size={15} className="text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" /> {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 pt-5 border-t border-line">
              {user ? (
                <>
                  <p className={`mb-2 ${gruppenTitel}`}>{v.deinPass}</p>
                  <AboPanel returnPath="/laden" lang={lang === "en" ? "en" : "de"} plan="vip" />
                </>
              ) : (
                <>
                  <p className="text-sm text-white/70">{v.twitchNoetig}</p>
                  <TwitchLoginButton className="mt-4" />
                </>
              )}
            </div>
            {onSchenk && <PassSchenken t={t} onSchenk={onSchenk} />}
          </div>
        </div>
      )}
    </section>
  );
}
