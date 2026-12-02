// ui/LadenHaus.jsx — der Laden vor dem Club (Runde 53, 29.11.2026; Nutzer: „einen Shop von den Kronkorken- und
// Echtgeld-Sachen für den Partykeller direkt als Shop vor dem Gebäude“). An der Theke drückt man E: Es öffnet sich ein
// Tablet wie das Menü — links die Abteilungen (Kleidung nach Körperstellen, Effekte), rechts die Stücke als Karten mit
// Preis in Kronkorken, Preis in Euro und „im VIP-Pass“. Gekauftes lässt sich gleich anziehen; der Kauf läuft über
// ../ladenKauf.js (Kronkorken sofort, Geld in einem neuen Tab). Andenken stehen hier nie (die kann man nicht kaufen).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crown, Feather, Footprints, Gem, Package, Shirt, Smile, Sparkles, Watch, X } from "lucide-react";
import { GRUPPEN, LADEN, TEILE, andenkenVon } from "../teile.js";
import { stueckStand } from "../umkleide.js";
import { useLadenBesitz } from "../../../utils/ladenBesitz.js";
import { useKonto } from "../../../utils/konto.js";
import { formatKk, kkText } from "../../../config/kronkorken.js";
import { KronkorkenIcon } from "../../../components/kronkorkenZeichen.js";
import KaufLeiste from "./KaufLeiste.jsx";
import LadenSets from "./LadenSets.jsx";

const SYMBOL = { Kopf: Crown, Gesicht: Smile, Oberkörper: Shirt, "Arme & Hände": Watch, "Beine & Füße": Footprints, Rücken: Feather, Effekte: Sparkles };
const euro = (cent) => (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });

/** Die Abteilungen: jede Gruppe aus teile.js, in der es Laden-Stücke gibt (ohne Andenken). */
function abteilungen() {
  return GRUPPEN.filter((g) => !g.nurAdmin)
    .map((g) => ({
      name: g.name,
      stuecke: g.plaetze.flatMap(([platz, label]) =>
        Object.keys(LADEN[platz] || {})
          .map(Number)
          .filter((nr) => !andenkenVon(platz, nr))
          .map((nr) => ({ platz, nr, label, name: TEILE[platz][nr - 1], artikel: LADEN[platz][nr] })),
      ),
    }))
    // (ein Artikel kann zwei Stücke freischalten — Hoodie mit Kapuze auf und ab, Effekte in allen Farben: einmal zeigen)
    .map((a) => ({ ...a, stuecke: a.stuecke.filter((s, i, alle) => alle.findIndex((x) => x.artikel.id === s.artikel.id) === i) }))
    .filter((a) => a.stuecke.length);
}

/**
 * @param {{ partyPrefs: object, onPartyPrefs: (teil: object) => void, vip: boolean, admin: boolean, onVip: () => void,
 *   onUmkleide: () => void, onAnprobieren?: (platz: string, nr: number) => void, onZu: () => void }} props
 *   onUmkleide: in die Umkleide wechseln (dort sieht man sich von vorn)
 *   onAnprobieren: dasselbe, mit diesem Stück zur Probe an der eigenen Figur (Runde 56)
 */
export default function LadenHaus({ partyPrefs, onPartyPrefs, vip, admin, onVip, onUmkleide, onAnprobieren, onZu }) {
  const besitz = useLadenBesitz("partykeller");
  const { konto } = useKonto();
  const liste = useMemo(abteilungen, []);
  const [abt, setAbt] = useState(liste[0]?.name || "");
  const [auswahl, setAuswahl] = useState(null); // { platz, nr }
  const zuRef = useRef(null);
  useEffect(() => {
    zuRef.current?.focus();
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);

  const sets = abt === "Sets";
  const offen = sets ? null : liste.find((a) => a.name === abt) || liste[0];
  const stand = (platz, nr) => stueckStand(platz, nr, { besitz, vip, admin });
  const anziehen = (platz, nr) => onPartyPrefs({ teile: { ...partyPrefs.teile, [platz]: nr } });
  const sel = auswahl ? { ...auswahl, name: TEILE[auswahl.platz][auswahl.nr - 1], ...stand(auswahl.platz, auswahl.nr) } : null;

  return (
    <div
      className="sa-menue-hintergrund"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tablet pk-tablet-menue pk-ladenhaus" role="dialog" aria-modal="true" aria-label="Laden">
        <header className="pk-t-kopf">
          <span className="pk-t-wer">
            <b>Laden</b>
          </span>
          {konto ? (
            <span className="pk-t-tempo pk-lh-stand" title="Deine Kronkorken — du sammelst sie beim Spielen">
              <KronkorkenIcon size={16} className="pk-lh-kk" />
              <b>{formatKk(konto.kronkorken ?? 0)}</b>
            </span>
          ) : (
            <span className="pk-t-tempo" title="Kronkorken sammelst und gibst du mit deinem Konto aus">
              <small>nicht angemeldet</small>
            </span>
          )}
          <button ref={zuRef} type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" onClick={onZu}>
            <X size={15} /><span>Weiter</span>
          </button>
        </header>
        <div className="pk-t-koerper">
          <nav className="pk-t-nav" role="tablist" aria-label="Abteilungen">
            {liste.map((a) => {
              const Icon = SYMBOL[a.name] || Gem;
              return (
                <button
                  key={a.name}
                  type="button"
                  role="tab"
                  aria-selected={!sets && offen?.name === a.name}
                  className={!sets && offen?.name === a.name ? "an" : ""}
                  onClick={() => {
                    setAbt(a.name);
                    setAuswahl(null);
                  }}
                >
                  <Icon size={18} />
                  <span>{a.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={abt === "Sets"}
              className={abt === "Sets" ? "an" : ""}
              onClick={() => {
                setAbt("Sets");
                setAuswahl(null);
              }}
            >
              <Package size={18} />
              <span>Sets</span>
            </button>
            <button type="button" className="pk-t-nav-fuss" onClick={onUmkleide} title="Dort siehst du dich von vorn und ziehst an, was du hast">
              <Shirt size={15} /><span>Zur Umkleide</span>
            </button>
          </nav>
          <main className="pk-t-inhalt">
            {sets && <LadenSets besitz={besitz} />}
            {offen?.name === "Effekte" && (
              <p className="pk-t-leer">Effekte sieht jeder im Saal. Mit dem VIP-Pass sind alle dabei; einzeln kaufst du sie mit Kronkorken oder Geld — ein Kauf schaltet alle Farben frei.</p>
            )}
            <div className="pk-lh-karten">
              {offen?.stuecke.map(({ platz, nr, label, name, artikel }) => {
                const st = stand(platz, nr);
                const hat = st.art === "frei";
                const traegt = partyPrefs.teile[platz] === nr;
                const gewaehlt = auswahl?.platz === platz && auswahl?.nr === nr;
                return (
                  <article key={artikel.id} className={`pk-lh-karte${hat ? " hat" : ""}${gewaehlt ? " gewaehlt" : ""}`}>
                    {/* wie das Stück an einem Blob aussieht (Runde 56; dieselben Bilder wie im Laden der Website) */}
                    <img className="pk-lh-bild" src={`/media/laden/${artikel.id}.webp`} alt="" loading="lazy" />
                    <span className="pk-lh-was">
                      <small>{label}</small>
                      <b>{offen.name === "Effekte" ? label : name}</b>
                    </span>
                    {hat ? (
                      <span className="pk-lh-preis pk-lh-hat">
                        <Check size={13} aria-hidden="true" />
                        {besitz.has(artikel.id) ? "Gekauft" : vip && artikel.vip ? "Im VIP-Pass" : "Dabei"}
                      </span>
                    ) : (
                      <span className="pk-lh-preis">
                        <KronkorkenIcon size={13} className="pk-lh-kk" />
                        {formatKk(artikel.preis)}
                        {artikel.cent > 0 && <em>· {euro(artikel.cent)}</em>}
                        {artikel.vip && <em className="pk-lh-vip">· VIP</em>}
                      </span>
                    )}
                    {st.saisonZu && !hat && <small className="pk-lh-saison">Gibt es nur zu seiner Jahreszeit</small>}
                    {hat ? (
                      <button type="button" className={`pk-t-btn pk-t-schmal${traegt ? " an" : ""}`} onClick={() => anziehen(platz, traegt ? 0 : nr)}>
                        <span>{traegt ? "Ausziehen" : "Anziehen"}</span>
                      </button>
                    ) : (
                      <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" disabled={st.saisonZu} onClick={() => setAuswahl({ platz, nr })} title={kkText(artikel.preis)}>
                        <span>Holen</span>
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </main>
        </div>
        {sel && (
          <KaufLeiste
            key={`${sel.platz}-${sel.nr}`}
            name={offen?.name === "Effekte" ? sel.label || sel.name : sel.name}
            artikelId={LADEN[sel.platz]?.[sel.nr]?.id || null}
            stand={sel}
            vip={vip}
            bild
            onAnprobieren={onAnprobieren ? () => onAnprobieren(sel.platz, sel.nr) : undefined}
            onGekauft={() => {
              anziehen(sel.platz, sel.nr);
              setAuswahl(null);
            }}
            onVip={onVip}
            onZu={() => setAuswahl(null)}
          />
        )}
      </div>
    </div>
  );
}
