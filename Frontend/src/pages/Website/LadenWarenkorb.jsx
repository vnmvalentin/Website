// pages/Website/LadenWarenkorb.jsx — Warenkorb und Verschenken im Laden (Runde 60, 01.12.2026; Wünsche des Nutzers:
// „Warenkorb im Shop, damit man nicht immer nur 2 € einzeln bezahlt“ und „Schenkoption bei Pässen oder Shopitems“).
//
//   WarenkorbLeiste       steht unten auf der Laden-Seite, sobald etwas im Korb liegt (nicht in der Kopfzeile — dort
//                         stehen nur die Punkte der Website). Seit 02.12.2026 der einzige Weg, ein Design für Geld zu
//                         kaufen; dazu steht neben den Reitern immer ein Knopf „Warenkorb“ (Laden.jsx LadenReiter)
//   WarenkorbFenster      die Kasse: Liste, Summe, „Für mich“ oder „Verschenken“, Zustimmung, eine Zahlung
//   GeschenkPassFenster   Premium-Abo oder VIP-Pass für eine feste Zeit verschenken (Einmalzahlung, kein Abo)
//   EmpfaengerFeld        Twitch-Name der beschenkten Person, mit Prüfung beim Server (was hat sie schon?)
//
// Der Korb selbst liegt im Browser (utils/warenkorb.js). Rechtliches wie in ladenKauf.jsx: der Knopf nennt die
// Zahlungspflicht, ohne Haken geht es nicht weiter (das Backend prüft mit); beim Geschenk verzichtet der KÄUFER auf
// das Widerrufsrecht (Wortlaut t.geschenk.zustimmung ↔ /widerruf).
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gift, ShoppingCart, User, X } from "lucide-react";
import { Button, Dialog, Field, Input, Segmented } from "../../components/ui";
import { euro, pruefeEmpfaenger, starteGeschenkPass, starteKorbKauf } from "../../utils/laden.js";
import { leereKorb, nimmAusKorb } from "../../utils/warenkorb.js";
import { merkeErwartung, vergissErwartung } from "./useLaden.js";

const text = (o, lang) => o?.[lang] || o?.de || "";
const LINK = "text-accent-soft hover:text-white underline-offset-2 hover:underline";

/** Datum für „beginnt am …“ */
const datum = (ms, lang) => new Date(ms).toLocaleDateString(lang === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "long", year: "numeric" });

/**
 * Leiste unten auf der Laden-Seite: Anzahl, Summe, „Zur Kasse“. Bleibt beim Scrollen am unteren Rand stehen.
 * @param {{ artikel: object[], t: object, lang: string, onOeffne: () => void }} props   artikel: was im Korb liegt
 */
export function WarenkorbLeiste({ artikel, t, lang, onOeffne }) {
  if (!artikel.length) return null;
  const summe = artikel.reduce((n, a) => n + (a.preisCent || 0), 0);
  return (
    <div className="sticky bottom-3 z-20 mt-6">
      <section aria-label={t.korb.titel} className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-accent bg-surface-raised px-4 py-3 shadow-xl shadow-black/50">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-on-accent" aria-hidden="true"><ShoppingCart size={18} /></span>
        <p className="min-w-0 flex-1 basis-28 text-sm text-white">
          <span className="block font-display text-base font-bold">{t.korb.titel}</span>
          <span className="block text-xs text-white/65 tabular-nums">{t.korb.anzahl(artikel.length)} · {euro(summe, lang)}</span>
        </p>
        {/* (am Handy ohne „Leeren“ — sonst rutscht „Zur Kasse“ in eine zweite Zeile; einzeln herausnehmen geht in der Kasse) */}
        <span className="hidden sm:inline"><Button variant="ghost" size="sm" onClick={() => leereKorb()}>{t.korb.leeren}</Button></span>
        <Button onClick={onOeffne}>{t.korb.oeffnen}</Button>
      </section>
    </div>
  );
}

/**
 * Twitch-Name der beschenkten Person. Geprüft wird auf Knopfdruck oder mit Enter; ändert sich der Name oder das, was
 * verschenkt werden soll, gilt die Prüfung nicht mehr.
 * @param {object} props
 * @param {string[]} [props.artikelIds]  Designs, die verschenkt werden sollen (der Server nennt, welche die Person schon hat)
 * @param {string|null} [props.plan]     Pass, der verschenkt werden soll
 * @param {(ergebnis: object|null) => void} props.onErgebnis  { name, login, hat, pass } oder null (ungeprüft / Fehler)
 */
export function EmpfaengerFeld({ artikelIds = [], plan = null, onErgebnis, t, disabled = false }) {
  const [name, setName] = useState("");
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState("");
  const [ok, setOk] = useState(null);
  const lauf = useRef(0);
  const g = t.geschenk;
  const schluessel = `${artikelIds.join(",")}|${plan || ""}`;

  const pruefe = async (wer = name) => {
    const n = wer.trim();
    if (!n) return;
    const nr = ++lauf.current;
    setLaedt(true);
    setFehler("");
    try {
      const d = await pruefeEmpfaenger({ name: n, artikelIds, plan });
      if (nr !== lauf.current) return;
      setOk(d);
      onErgebnis(d);
    } catch (e) {
      if (nr !== lauf.current) return;
      setOk(null);
      onErgebnis(null);
      setFehler(g.fehler[e.code] || g.fehler.sonst);
    } finally {
      if (nr === lauf.current) setLaedt(false);
    }
  };

  // Was verschenkt wird, hat sich geändert (Design entfernt, andere Laufzeit zählt nicht dazu): neu prüfen, falls schon geprüft
  const geprueft = useRef(false);
  geprueft.current = Boolean(ok);
  useEffect(() => {
    if (geprueft.current) pruefe();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur bei geändertem Inhalt, nicht bei jedem Tastendruck
  }, [schluessel]);

  const aendere = (e) => {
    setName(e.target.value);
    lauf.current += 1;
    setLaedt(false);
    if (ok) { setOk(null); onErgebnis(null); }
    setFehler("");
  };

  return (
    <div>
      <div className="flex items-end gap-2">
        <Field label={g.an} className="min-w-0 flex-1" error={fehler || undefined} hint={ok ? undefined : g.anHinweis}>
          <Input value={name} onChange={aendere} disabled={disabled} maxLength={26} autoComplete="off" autoCapitalize="none" spellCheck={false}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pruefe(); } }} />
        </Field>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="secondary" size="sm" onClick={() => pruefe()} disabled={disabled || !name.trim()} loading={laedt} loadingText={g.prueft}>{g.pruefen}</Button>
        {ok && (
          <p role="status" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-200">
            <Check size={15} aria-hidden="true" /><span>{g.gefunden(ok.name)}</span>
          </p>
        )}
      </div>
    </div>
  );
}

/** Haken zur Zustimmung + Verweis auf AGB und Widerrufsrecht (wie im Kauf-Fenster) */
function Zustimmung({ wert, onChange, satz, t }) {
  return (
    <>
      <label className="flex items-start gap-3 p-3 rounded-md bg-white/[0.04] cursor-pointer select-none">
        <input type="checkbox" className="mt-0.5 w-4 h-4 accent-accent shrink-0" checked={wert} onChange={(e) => onChange(e.target.checked)} />
        <span className="text-xs text-white/75">{satz}</span>
      </label>
      <p className="text-xs text-white/55">
        {t.rechtsTexte.vor}
        <Link to="/agb" target="_blank" className={LINK}>{t.rechtsTexte.agb}</Link>
        {t.rechtsTexte.mitte}
        <Link to="/widerruf" target="_blank" className={LINK}>{t.rechtsTexte.widerruf}</Link>
        {t.rechtsTexte.nach}
      </p>
    </>
  );
}

/**
 * Die Kasse des Warenkorbs.
 * @param {object} props
 * @param {boolean} props.offen
 * @param {string[]} props.korb         IDs im Korb
 * @param {Map<string, object>} props.artikelVon   Katalog: ID → Artikel
 * @param {object} [props.spiele]       katalog.spiele (Name des Spiels je Zeile)
 * @param {string[]} props.besitz       eigene Designs
 * @param {boolean} props.geschenke     Verschenken ist möglich (katalog.geschenke)
 * @param {boolean} [props.alsGeschenk] gleich mit „Verschenken“ öffnen
 * @param {() => void} [props.onZuDenDesigns]  leerer Korb: Knopf, der zum Reiter „Designs“ führt
 */
export function WarenkorbFenster({ offen, onClose, korb, artikelVon, spiele, besitz = [], geschenke = false, alsGeschenk = false, t, lang, returnPath = "/laden", onZuDenDesigns }) {
  const [modus, setModus] = useState("ich"); // ich | geschenk
  const [an, setAn] = useState(null); // geprüfter Empfänger
  const [zustimmung, setZustimmung] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const k = t.korb;
  const g = t.geschenk;

  useEffect(() => {
    if (!offen) return;
    setModus(alsGeschenk && geschenke ? "geschenk" : "ich");
    setAn(null);
    setZustimmung(false);
    setBusy(false);
    setFehler("");
  }, [offen, alsGeschenk, geschenke]);

  const schenkt = modus === "geschenk";
  // Zeilen: was es (noch) gibt, mit seinem Stand — „weg“ = nicht mehr im Katalog, „zu“ = Saison vorbei / nur für Kronkorken
  const zeilen = useMemo(() => korb.map((id) => {
    const a = artikelVon.get(id);
    if (!a) return { id, a: null, nichtDa: true };
    return { id, a, nichtDa: !a.preisCent || (a.saison && a.saison.offen === false), meins: besitz.includes(id) };
  }), [korb, artikelVon, besitz]);
  const ids = zeilen.filter((z) => z.a).map((z) => z.id);
  const summe = zeilen.reduce((n, z) => n + (z.a?.preisCent || 0), 0);
  const nichtDa = zeilen.some((z) => z.nichtDa);
  const meins = !schenkt && zeilen.some((z) => z.meins);
  const hatSchon = schenkt && an ? an.hat.filter((id) => korb.includes(id)) : [];
  const bereit = zeilen.length > 0 && !nichtDa && !meins && (!schenkt || (an && hatSchon.length === 0));

  const kaufen = async () => {
    setBusy(true);
    setFehler("");
    merkeErwartung(schenkt ? { typ: "geschenk", artikelIds: ids } : { typ: "korb", artikelIds: ids });
    try {
      await starteKorbKauf({ artikelIds: ids, fuer: schenkt ? an.login : null, zustimmung, lang, returnPath });
    } catch (e) {
      vergissErwartung();
      setFehler(g.fehler[e.code] || t.fehler);
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={offen}
      onClose={onClose}
      dismissible={!busy}
      width="lg"
      kicker={t.kicker}
      title={zeilen.length ? k.kaufTitel : k.titel}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>{t.abbrechen}</Button>
          {zeilen.length > 0 && <Button onClick={kaufen} disabled={!bereit || !zustimmung} loading={busy} loadingText={t.oeffne}>{t.zahlungspflichtig}</Button>}
        </>
      )}
    >
      {zeilen.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-sm leading-relaxed text-white/70">{k.leer}</p>
          {onZuDenDesigns && <Button variant="secondary" onClick={onZuDenDesigns}>{k.zuDenDesigns}</Button>}
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="divide-y divide-line rounded-lg border border-line">
            {zeilen.map(({ id, a, nichtDa: zu, meins: schon }) => {
              const name = a ? text(a.name, lang) : id;
              const fremdSchon = hatSchon.includes(id);
              return (
                <li key={id} className="flex items-center gap-3 p-2.5">
                  {a?.bild
                    ? <img src={a.bild} alt="" className="h-12 w-16 shrink-0 rounded-md border border-line bg-black/30 object-cover" />
                    : <span className="h-12 w-16 shrink-0 rounded-md border border-line bg-black/30" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{name}</span>
                    <span className="block truncate text-xs text-white/55">
                      {zu ? <span className="font-semibold text-amber-200">{k.nichtDa}</span>
                        : !schenkt && schon ? <span className="font-semibold text-amber-200">{k.gehoertSchon}</span>
                          : fremdSchon ? <span className="font-semibold text-amber-200">{g.hatDas(an.name)}</span>
                            : text(spiele?.[a.spiel]?.name, lang)}
                    </span>
                  </span>
                  {a?.preisCent ? <span className="shrink-0 text-sm font-bold tabular-nums text-white">{euro(a.preisCent, lang)}</span> : null}
                  <Button variant="ghost" size="sm" icon={X} aria-label={k.ausDemKorbAria(name)} disabled={busy} onClick={() => nimmAusKorb(id)} />
                </li>
              );
            })}
          </ul>

          <div className="flex items-baseline justify-between gap-4">
            <p className="text-sm text-white/65">{k.summe} <span className="text-xs text-white/45">· {k.eineZahlung}</span></p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-white">{euro(summe, lang)}</p>
          </div>

          {geschenke && (
            <div className="rounded-lg border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white/70">{k.fuerWen}</p>
                <Segmented size="sm" label={k.fuerWen} value={modus} onChange={(m) => { setModus(m); setZustimmung(false); setFehler(""); }}
                  options={[{ value: "ich", label: k.fuerMich, icon: User }, { value: "geschenk", label: k.verschenken, icon: Gift }]} />
              </div>
              {schenkt && (
                <div className="mt-3">
                  <EmpfaengerFeld artikelIds={ids} onErgebnis={setAn} t={t} disabled={busy} />
                  {an && hatSchon.length === 0 && <p className="mt-2 text-xs text-white/55">{g.sieSieht}</p>}
                </div>
              )}
            </div>
          )}

          {nichtDa && <p className="text-xs font-semibold text-amber-200">{k.nichtDaHinweis}</p>}
          {meins && !nichtDa && <p className="text-xs font-semibold text-amber-200">{k.schonHinweis}</p>}
          {hatSchon.length > 0 && (
            <p className="text-xs font-semibold text-amber-200">{g.hatSchon(an.name, hatSchon.map((id) => text(artikelVon.get(id)?.name, lang) || id).join(", "))}</p>
          )}

          <p className="text-xs text-white/50">{t.hinweisEu}</p>
          <Zustimmung wert={zustimmung} onChange={setZustimmung} satz={schenkt ? g.zustimmung : t.zustimmung} t={t} />
          {fehler && <p role="alert" className="text-xs text-red-300">{fehler}</p>}
        </div>
      )}
    </Dialog>
  );
}

/**
 * Einen Pass verschenken: Laufzeit wählen, Empfänger prüfen, einmal bezahlen.
 * @param {object} props
 * @param {{ plan: string, name: object, laufzeiten: { monate: number, tage: number, cent: number }[] } | null} props.angebot
 *   aus katalog.paesse; null = Fenster zu
 */
export function GeschenkPassFenster({ angebot, onClose, t, lang, returnPath = "/laden" }) {
  const [monate, setMonate] = useState(1);
  const [an, setAn] = useState(null);
  const [zustimmung, setZustimmung] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const offen = Boolean(angebot);
  const g = t.geschenk;

  useEffect(() => {
    if (!offen) return;
    setMonate(1);
    setAn(null);
    setZustimmung(false);
    setBusy(false);
    setFehler("");
  }, [offen]);

  const laufzeit = angebot?.laufzeiten.find((l) => l.monate === monate) || angebot?.laufzeiten[0];
  const name = angebot ? text(angebot.name, lang) : "";
  const geht = an?.pass?.moeglich === true;
  const spaeter = geht && an.pass.ab > Date.now() + 60_000;

  const kaufen = async () => {
    setBusy(true);
    setFehler("");
    merkeErwartung({ typ: "geschenk" });
    try {
      await starteGeschenkPass({ plan: angebot.plan, monate: laufzeit.monate, fuer: an.login, zustimmung, lang, returnPath });
    } catch (e) {
      vergissErwartung();
      setFehler(e.code === "pass-nicht" ? (g.passNicht[e.data?.grund] || g.passNicht.dauerhaft)(an.name) : g.fehler[e.code] || t.fehler);
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={offen}
      onClose={onClose}
      dismissible={!busy}
      kicker={g.kicker}
      title={g.passTitel(name)}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>{t.abbrechen}</Button>
          <Button onClick={kaufen} disabled={!geht || !zustimmung} loading={busy} loadingText={t.oeffne}>{t.zahlungspflichtig}</Button>
        </>
      )}
    >
      {angebot && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-white/70">{g.passText}</p>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-white/70">{g.laufzeit}</p>
            <div role="group" aria-label={g.laufzeit} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {angebot.laufzeiten.map((l) => {
                const aktiv = l.monate === laufzeit.monate;
                return (
                  <button key={l.monate} type="button" aria-pressed={aktiv} disabled={busy} onClick={() => setMonate(l.monate)}
                    className={`rounded-lg border px-2 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft ${aktiv ? "border-accent bg-accent/10" : "border-line bg-white/[0.03] hover:border-white/25"}`}>
                    <span className="block text-sm font-bold text-white">{g.monate(l.monate)}</span>
                    <span className="block text-xs text-white/55 tabular-nums">{g.tage(l.tage)}</span>
                    <span className="block text-xs font-semibold text-white/80 tabular-nums">{euro(l.cent, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <EmpfaengerFeld plan={angebot.plan} onErgebnis={setAn} t={t} disabled={busy} />
          {an?.pass && !an.pass.moeglich && (
            <p role="alert" className="text-xs font-semibold text-amber-200">{(g.passNicht[an.pass.grund] || g.passNicht.dauerhaft)(an.name)}</p>
          )}
          {geht && <p className="text-xs text-white/60">{spaeter ? g.passAb(an.name, datum(an.pass.ab, lang)) : g.passSofort(an.name)} {g.sieSieht}</p>}

          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
            <p className="text-sm font-semibold text-white">{name} · {g.monate(laufzeit.monate)}</p>
            <p className="text-lg font-bold text-white tabular-nums whitespace-nowrap">
              {euro(laufzeit.cent, lang)} <span className="text-xs font-semibold text-white/55">{t.einmalig}</span>
            </p>
          </div>
          <p className="text-xs text-white/50">{t.hinweisEu}</p>
          <Zustimmung wert={zustimmung} onChange={setZustimmung} satz={g.zustimmungPass} t={t} />
          {fehler && <p role="alert" className="text-xs text-red-300">{fehler}</p>}
        </div>
      )}
    </Dialog>
  );
}
