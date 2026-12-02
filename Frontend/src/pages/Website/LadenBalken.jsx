// pages/Website/LadenBalken.jsx — der Balken eines Spiels im Laden (/laden, Laden.jsx): alle seine Designs in einer
// Reihe von links nach rechts, wie die Umkleide der Virtual Farm. Das Design in der Mitte ist das gewählte — größer,
// deckend, mit Rahmen — und steht rechts daneben ausführlich: Name, Text, Preis, „In den Warenkorb“. Die Nachbarn sind kleiner
// und blasser. Blättern: Pfeile links und rechts, Pfeiltasten, Wischen, Klick auf ein Nachbar-Design oder die Marken
// darunter. Hat ein Spiel mehrere Arten von Designs (Stoffe, Bälle, Plätze), springen die Reiter oben zur ersten.
// Im Detailfeld außerdem: „Anprobieren“ (LadenAnprobe.jsx) und das Herz für die Wunschliste. Derselbe Balken zeigt
// oben im Laden die Wunschliste selbst (Designs aus mehreren Spielen, deshalb mit `spiele`).
//
// Die Hervorhebung der Mitte ist hier ausdrücklich gewünscht (sonst gilt: keine Größen-Effekte) — sie zeigt den
// Zustand „ausgewählt“, nicht den Mauszeiger.
//
// Seit 29.11.2026 auch für Kronkorken (waehrung="kk", Reiter „Kronkorken“ im Laden): Preis mit dem Zeichen der Währung,
// Kaufen ausgegraut mit „Dir fehlen N“, solange der eigene Stand nicht reicht.
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Eye, Gem, Gift, Heart, ShoppingCart } from "lucide-react";
import { Button } from "../../components/ui";
import { KronkorkenBetrag } from "../../components/Kronkorken.jsx";
import { formatKk, kkText } from "../../config/kronkorken.js";
import { euro, ordneNachGruppe, saisonText } from "../../utils/laden.js";

const text = (x, lang) => (x ? x[lang] || x.de : "");

// Die Pfeile hängen an der Mitte der Bilder (--w × 3/4 Bildhöhe, halbe davon), nicht an der Mitte des ganzen Bereichs: Der
// wird am großen Bildschirm so hoch wie das Detailfeld daneben, und das wächst mit dem Text des Designs — vorher sprangen
// die Pfeile beim Blättern, und man konnte nicht auf derselben Stelle weiterklicken.
function PfeilKnopf({ richtung, label, onClick, nurBreit = false }) {
  const Icon = richtung < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className={`absolute top-[calc(var(--w)*0.375)] -translate-y-1/2 ${richtung < 0 ? "left-2 sm:left-4" : "right-2 sm:right-4"} z-10 ${nurBreit ? "hidden sm:flex" : "flex"} h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-black/80 text-white/80 transition-colors hover:border-white/35 hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft`}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}

/**
 * @param {object} props
 * @param {{ spiel: string, info: { name: object, pfad: string, wo: object|null }, artikel: object[] }} props.gruppe
 * @param {string[]} props.besitz        IDs der gekauften Designs
 * @param {boolean} props.verfuegbar     Bezahlen ist eingerichtet
 * @param {(artikel: object) => void} [props.onKauf]   Kauf mit Kronkorken (nur waehrung "kk" — für Geld gibt es seit
 *                                       02.12.2026 nur den Warenkorb: onKorb)
 * @param {string[]} [props.wunsch]      IDs auf der Wunschliste
 * @param {(artikel: object, an: boolean) => void} [props.onWunsch]   Herz im Detailfeld
 * @param {(artikel: object) => void} [props.onAnprobe]               Knopf „Anprobieren“ (LadenAnprobe.jsx)
 * @param {object} [props.spiele]        nur für gemischte Balken (Wunschliste): { spielId: { name } } — zeigt je Design das Spiel
 * @param {string} [props.farbe]         Farbe des Spiels (config/uebersichtLook.js): Kopf des Balkens und Rahmen des gewählten Designs
 * @param {"euro"|"kk"} [props.waehrung] kk: Preis in Kronkorken (Reiter „Kronkorken“ im Laden), Kaufen nur mit genug Stand
 * @param {number|null} [props.stand]    eigener Stand an Kronkorken (null = nicht angemeldet) — nur bei waehrung "kk"
 * @param {string} [props.idPrefix]      Sprungziel des Balkens: `<idPrefix>-<spiel>` (Standard designs)
 * @param {string[]} [props.korb]           IDs im Warenkorb (Runde 60)
 * @param {(artikel: object, hinein: boolean) => void} [props.onKorb]  in den Warenkorb legen / herausnehmen (nur Designs für Geld)
 * @param {() => void} [props.onKasse]   Kasse des Warenkorbs öffnen (steht am Design, sobald es im Korb liegt)
 * @param {(artikel: object) => void} [props.onSchenk]  ein Design verschenken, das man selbst schon hat
 * @param {(artikel: object) => void} [props.onKaufAndere]  Kauf in der anderen Währung (Runde 53: Stücke mit zwei Preisen —
 *                                       im Reiter Kronkorken „Oder für 1,99 € kaufen“, bei den Designs „Oder für 900 Kronkorken“)
 */
export default function LadenBalken({ gruppe, lang, t, besitz = [], verfuegbar, onKauf, onKaufAndere, wunsch = [], onWunsch, onAnprobe, spiele = null, farbe, waehrung = "euro", stand = null, idPrefix = "designs", korb = [], onKorb, onKasse, onSchenk }) {
  const { sortiert, marken } = useMemo(() => ordneNachGruppe(gruppe.artikel), [gruppe.artikel]);
  const n = sortiert.length;
  const [gewaehlt, setGewaehlt] = useState(0);
  const index = Math.min(gewaehlt, n - 1);
  const titelId = useId();
  const zug = useRef(null); // Wischen: Startpunkt und ob schon geblättert wurde

  // Wie die Reihe steht: bis drei Designs stehen alle mittig still (nur der Rahmen wandert); ab sieben läuft sie im
  // Kreis, damit links und rechts der Mitte immer Nachbarn stehen; dazwischen rückt die Reihe, bis das gewählte mittig ist.
  // (Im Kreis braucht es sieben: ein Design, das die Seite wechselt, muss vorher und nachher außer Sicht sein.)
  const art = n <= 3 ? "fest" : n >= 7 ? "rund" : "reihe";

  const geh = useCallback((schritt) => setGewaehlt((i) => (Math.min(i, n - 1) + schritt + n) % n), [n]);

  const taste = (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); geh(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); geh(1); }
    else if (e.key === "Home") { e.preventDefault(); setGewaehlt(0); }
    else if (e.key === "End") { e.preventDefault(); setGewaehlt(n - 1); }
  };
  const zugStart = (e) => { zug.current = { x: e.clientX, gewischt: false }; };
  const zugEnde = (e) => {
    const z = zug.current;
    if (!z) return;
    const dx = e.clientX - z.x;
    if (Math.abs(dx) > 40) { z.gewischt = true; geh(dx < 0 ? 1 : -1); }
  };

  const a = sortiert[index];
  if (!a) return null;
  const hat = besitz.includes(a.id);
  const gewuenscht = wunsch.includes(a.id);
  const imKorb = korb.includes(a.id);
  const name = text(a.name, lang);
  const kk = waehrung === "kk";
  const preis = kk ? kkText(a.preisKk, lang) : euro(a.preisCent, lang);
  // Kronkorken: wie viele noch fehlen (nur angemeldet; ohne Anmeldung führt der Knopf zur Anmeldung)
  const fehlt = kk && stand !== null ? Math.max(0, a.preisKk - stand) : 0;
  // Saison-Stück außerhalb seiner Zeit: zu sehen, aber nicht zu kaufen
  const zu = !!a.saison && a.saison.offen === false;
  // dasselbe Stück in der anderen Währung (nur, wenn es den Preis dort gibt)
  const andere = onKaufAndere && !zu ? (kk ? (a.preisCent ? t.oderGeld(euro(a.preisCent, lang)) : null) : (a.preisKk ? t.oderKk(kkText(a.preisKk, lang)) : null)) : null;
  const spielName = text(gruppe.info.name, lang);
  const aktiveMarke = [...marken].reverse().find((m) => m.start <= index);

  return (
    // Mit Farbe: der Kopf steht in der Farbe des Spiels (dunkle Schrift), das gewählte Design trägt sie als Rahmen
    <section id={`${idPrefix}-${gruppe.spiel}`} aria-labelledby={titelId} style={farbe ? { "--kachel": farbe } : undefined}
      className="scroll-mt-20 overflow-hidden rounded-lg border border-line bg-surface">
      <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pt-5 pb-4 sm:px-6 ${farbe ? "bg-[var(--kachel)] text-[#14110a]" : ""}`}>
        <div className="min-w-0">
          <p className={`text-xs font-bold uppercase tracking-[0.12em] ${farbe ? "text-black/55" : "text-white/45"}`}>{t.anzahlDesigns(n)}</p>
          <h3 id={titelId} className={`mt-1 font-display text-2xl font-extrabold sm:text-3xl ${farbe ? "text-[#14110a]" : "text-white"}`}>{spielName}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {marken.length > 1 && (
            <div className="flex flex-wrap gap-1" role="group" aria-label={t.gruppenAria(spielName)}>
              {marken.map((m) => (
                <button key={m.schluessel} type="button" aria-pressed={aktiveMarke?.schluessel === m.schluessel} onClick={() => setGewaehlt(m.start)}
                  className={`border-b-2 px-2.5 py-1.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft ${aktiveMarke?.schluessel === m.schluessel
                    ? (farbe ? "border-[#14110a] text-[#14110a]" : "border-accent text-white")
                    : (farbe ? "border-transparent text-black/55 hover:text-black" : "border-transparent text-white/55 hover:text-white")}`}>
                  {text(m.gruppe, lang)}
                </button>
              ))}
            </div>
          )}
          {gruppe.info.pfad && (
            <Link to={gruppe.info.pfad} className={`group inline-flex items-center gap-1 text-sm font-bold transition-colors ${farbe ? "text-[#14110a] hover:text-black" : "text-accent-soft hover:text-white"}`}>
              {t.spielOeffnen} <ArrowRight size={12} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </header>

      {/* Am Handy eine Spalte mit minmax(0, 1fr): Mit „auto“ wuchs sie bei zwei, drei still stehenden Designs auf deren
          ganze Breite, und das Detailfeld samt Kaufen-Knopf ragte rechts aus dem Bild */}
      <div className={`grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_20rem] ${farbe ? "" : "border-t border-line"}`}>
        {/* Reihe: das gewählte Design steht in der Mitte. --w Kartenbreite, --g Lücke. */}
        <div className="relative py-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-soft [--g:12px] [--w:158px] sm:[--g:16px] sm:[--w:236px]"
          role="group" aria-roledescription="carousel" aria-label={t.balkenAria(spielName)} tabIndex={0} onKeyDown={taste}>
          {/* Reihe und Pfeile in einem eigenen Rahmen, damit die Pfeile an den Bildern hängen */}
          <div className="relative">
          <div className="touch-pan-y overflow-hidden" onPointerDown={zugStart} onPointerUp={zugEnde} onPointerCancel={() => { zug.current = null; }}>
            {/* „fest“ passt am Handy nicht nebeneinander (drei Karten sind breiter als der Bildschirm): dort rückt die Reihe
                wie bei „reihe“, ab sm stehen die Karten still in der Mitte */}
            <ul className={art === "rund" ? "relative h-[calc(var(--w)*0.75+2.125rem)]" : `flex gap-[var(--g)] transition-transform duration-300 ease-out motion-reduce:transition-none ${art === "fest" ? "max-sm:[transform:translateX(var(--reihe))] sm:justify-center" : ""}`}
              style={art === "reihe" ? { transform: `translateX(calc(50% - (var(--w) + var(--g)) * ${index} - var(--w) / 2))` }
                : art === "fest" ? { "--reihe": `calc(50% - (var(--w) + var(--g)) * ${index} - var(--w) / 2)` } : undefined}>
              {sortiert.map((x, i) => {
                const mitte = i === index;
                const gehoert = besitz.includes(x.id);
                // Im Kreis: Abstand zur Mitte auf dem kürzesten Weg (…, -1, 0, 1, …); weiter außen unsichtbar
                const d = ((i - index + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
                const fern = art === "rund" && Math.abs(d) >= 3;
                return (
                  <li key={x.id} aria-hidden={fern || undefined}
                    className={art === "rund"
                      ? `absolute left-1/2 top-0 w-[var(--w)] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${fern ? "pointer-events-none opacity-0" : ""}`
                      : "w-[var(--w)] shrink-0"}
                    style={art === "rund" ? { transform: `translateX(calc(-50% + (var(--w) + var(--g)) * ${d}))` } : undefined}>
                    <button type="button" tabIndex={-1} aria-current={mitte ? "true" : undefined} aria-label={t.designVon(text(x.name, lang), i + 1, n)}
                      onClick={() => { if (zug.current?.gewischt) { zug.current = null; return; } setGewaehlt(i); }}
                      className={`block w-full overflow-hidden rounded-md border bg-black text-left transition-[transform,opacity,border-color] duration-300 ease-out motion-reduce:transition-none ${mitte ? "border-2 border-[var(--kachel,var(--color-accent))] opacity-100" : "scale-[0.86] border-line opacity-45 hover:opacity-80"}`}>
                      <span className="relative block aspect-[4/3] bg-black/40">
                        {x.bild && <img src={x.bild} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />}
                        {gehoert && (
                          <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md border border-emerald-400/40 bg-emerald-950/90 text-emerald-200">
                            <Check size={13} aria-hidden="true" />
                          </span>
                        )}
                        {!gehoert && wunsch.includes(x.id) && (
                          <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-black/75 text-rose-300">
                            <Heart size={12} fill="currentColor" aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      <span className="block truncate px-2.5 py-2 text-xs font-semibold text-white/85">{text(x.name, lang)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {n > 1 && (
            <>
              {/* Seit 29.11.2026 rückt auch „fest“ am Handy (siehe oben) — die Pfeile gibt es deshalb überall */}
              <PfeilKnopf richtung={-1} label={t.vorheriges} onClick={() => geh(-1)} />
              <PfeilKnopf richtung={1} label={t.naechstes} onClick={() => geh(1)} />
            </>
          )}
          </div>
          {n > 1 && (
            <>
              <div className="mt-3 flex flex-wrap justify-center gap-1 px-4">
                {sortiert.map((x, i) => (
                  <button key={x.id} type="button" tabIndex={-1} aria-label={t.designVon(text(x.name, lang), i + 1, n)} onClick={() => setGewaehlt(i)} className="group px-0.5 py-2">
                    <span className={`block h-1 w-5 rounded-sm transition-colors ${i === index ? "bg-white" : "bg-white/20 group-hover:bg-white/45"}`} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Das gewählte Design ausführlich */}
        <div className="flex flex-col border-t border-line bg-black/20 p-4 sm:p-6 lg:border-l lg:border-t-0" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/45">
            {spiele?.[a.spiel] ? `${text(spiele[a.spiel].name, lang)} · ` : ""}{a.gruppe ? `${text(a.gruppe, lang)} · ` : ""}{index + 1} / {n}
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-white">{name}</p>
          {a.text && <p className="mt-2 text-sm leading-relaxed text-white/65">{text(a.text, lang)}</p>}
          {(a.vip || a.saison) && (
            <ul className="mt-3 space-y-1 text-xs font-semibold">
              {a.vip && <li className="flex items-center gap-1.5 text-accent-soft"><Gem size={13} aria-hidden="true" /><span>{t.vipEnthalten}</span></li>}
              {a.saison && <li className="flex items-center gap-1.5 text-white/65"><CalendarDays size={13} aria-hidden="true" /><span>{t.saisonNur(saisonText(a.saison, lang))}</span></li>}
            </ul>
          )}
          <div className="mt-auto pt-5">
            {hat ? (
              <>
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-200"><Check size={15} aria-hidden="true" /> {t.gehoertDir}</p>
                {gruppe.info.wo && <p className="mt-1.5 text-xs leading-relaxed text-white/55">{text(gruppe.info.wo, lang)}</p>}
                {/* Verschenken geht auch, wenn man es selbst schon hat (legt es in den Warenkorb und öffnet die Kasse) */}
                {onSchenk && a.preisCent && !zu && verfuegbar && (
                  <div className="mt-3"><Button variant="secondary" size="sm" icon={Gift} onClick={() => onSchenk(a)}>{t.geschenk.designVerschenken}</Button></div>
                )}
              </>
            ) : kk ? (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <KronkorkenBetrag wert={a.preisKk} size={26} className="font-display text-3xl font-extrabold text-white" />
                <div className="flex flex-col items-end gap-1">
                  <Button size="lg" disabled={fehlt > 0 || zu} aria-label={t.kk.kaufenAria(name, preis)} onClick={() => onKauf(a)}>
                    {stand === null ? t.kk.anmeldenKauf : t.kk.kaufen}
                  </Button>
                  {zu ? <span className="text-xs font-semibold text-white/60">{t.saisonZu}</span>
                    : fehlt > 0 && <span className="text-xs font-semibold text-white/60 tabular-nums">{t.kk.fehlen(formatKk(fehlt, lang))}</span>}
                </div>
              </div>
            ) : (
              // Für Geld gibt es seit 02.12.2026 nur noch den Warenkorb (Nutzer: „auf Warenkorb only umstellen“): ein Knopf
              // legt hinein, bezahlt wird in der Kasse. Liegt es schon darin, steht hier der Weg zur Kasse.
              // Preis und Knopf untereinander: „In den Warenkorb“ passt im schmalen Detailfeld nicht neben den Preis
              <div className="space-y-3">
                <p className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {preis} <span className="text-xs font-semibold text-white/50">{t.einmalig}</span>
                </p>
                {imKorb ? (
                  <Button size="lg" block icon={ShoppingCart} onClick={() => onKasse?.()}>{t.korb.oeffnen}</Button>
                ) : (
                  <Button size="lg" block icon={ShoppingCart} disabled={!verfuegbar || zu || !onKorb} aria-label={t.korb.inDenKorbAria(name)} onClick={() => onKorb(a, true)}>{t.korb.inDenKorb}</Button>
                )}
              </div>
            )}
            {!hat && zu && !kk && <p className="mt-1.5 text-xs font-semibold text-white/60">{t.saisonZu}</p>}
            {!hat && !kk && imKorb && onKorb && (
              <p className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-200"><Check size={15} aria-hidden="true" /><span>{t.korb.imKorb}</span></span>
                <Button variant="ghost" size="sm" aria-label={t.korb.ausDemKorbAria(name)} onClick={() => onKorb(a, false)}>{t.korb.herausnehmen}</Button>
              </p>
            )}
            {!hat && andere && (
              <div className="mt-2 flex justify-end">
                {/* Im Reiter Kronkorken führt der Geldpreis ebenfalls in den Warenkorb, nicht auf eine eigene Bezahlseite */}
                <Button variant="ghost" size="sm" icon={kk ? (imKorb ? Check : ShoppingCart) : undefined} disabled={kk && !verfuegbar} aria-pressed={kk ? imKorb : undefined}
                  onClick={() => (kk && imKorb && onKorb ? onKorb(a, false) : onKaufAndere(a))}>{kk && imKorb ? t.oderGeldImKorb(euro(a.preisCent, lang)) : andere}</Button>
              </div>
            )}
            {(onAnprobe || (!hat && onWunsch)) && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {onAnprobe && <Button variant="secondary" size="sm" icon={Eye} onClick={() => onAnprobe(a)}>{t.anprobieren}</Button>}
                {!hat && onWunsch && (
                  <Button variant="ghost" size="sm" aria-pressed={gewuenscht} onClick={() => onWunsch(a, !gewuenscht)}>
                    <Heart size={14} aria-hidden="true" className={gewuenscht ? "text-rose-300" : ""} fill={gewuenscht ? "currentColor" : "none"} />
                    {gewuenscht ? t.wunschAus : t.wunschAn}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
