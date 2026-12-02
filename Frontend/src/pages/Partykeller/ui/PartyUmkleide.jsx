// ui/PartyUmkleide.jsx — die Umkleide im Partykeller (Kabine neben der Fotobox, oder „Umkleide“ im Menü): Man sieht sich
// von vorn, am rechten Rand liegt die Leiste. Jede Wahl sitzt sofort an der Figur (Nutzer 25.11.2026), die Musik läuft
// weiter, und Blob und Party-Sachen stehen in EINER Umkleide (Nutzer 29.11.2026).
//
// Seit Runde 53 (29.11.2026, Nutzer: „beim Umziehen wird es jetzt echt viel — das Menü und das Umziehen wesentlich
// verbessern, damit es übersichtlich bleibt“): oben Reiter je Körperstelle (Blob, Kopf, Gesicht, Oberkörper, Arme,
// Beine, Rücken, Spaß, Effekte, Hand, Outfits — aus teile.js GRUPPEN), darin je Platz eine Reihe Kacheln. Was man noch
// nicht hat, trägt ein Schloss mit Preis; ein Klick darauf zeigt unten, wie man es bekommt (kaufen, VIP-Pass, Saison).
// Dazu: im Bild gedrückt halten und ziehen dreht die eigene Figur (scene/saalSzene.js, Nutzer: „mit Mausklick gedrückt
// halten drehen und nicht automatisch“), „Zufall“ (ein Outfit aus allem, was man tragen darf) und gespeicherte Outfits
// (ohne Pass ein Platz, mit Pass drei).
//
// Runde 56 (Nutzer: „besser zeigen, was man kauft“): Ein gewähltes gesperrtes Stück trägt man zur Probe (onProbe —
// nur im eigenen Bild); aus dem Laden kommt man mit „Anprobieren“ hierher, das Stück ist dann schon gewählt (start).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crown, Dices, Feather, Footprints, Gem, Hand, Lock, PartyPopper, Pencil, Save, Shirt, Smile, Sparkles, Star, Watch, X } from "lucide-react";
import BlobFelder from "./BlobFelder.jsx";
import { STAEBE } from "../staebe.js";
import { GRUPPEN, HAAR_FARBEN, TEILE, andenkenVon, ladenStueck, nurVip, versteckt, vomOrt } from "../teile.js";
import { treueAb } from "../treue.js";
import VipBand from "./VipBand.jsx";
import KaufLeiste from "./KaufLeiste.jsx";
import { stueckStand, zufallsOutfit } from "../umkleide.js";
import { useLadenBesitz } from "../../../utils/ladenBesitz.js";
import { kkText } from "../../../config/kronkorken.js";
import { OUTFIT_FREI, OUTFIT_PLAETZE } from "../kontoStand.js";
import { ladeOutfits, speichereOutfits } from "../prefs.js";

/** Symbol je Gruppe (Name aus teile.js GRUPPEN). */
const GRUPPEN_SYMBOL = {
  "In der Hand": Hand,
  Kopf: Crown,
  Gesicht: Smile,
  Oberkörper: Shirt,
  "Arme & Hände": Watch,
  "Beine & Füße": Footprints,
  Rücken: Feather,
  Spaßteile: PartyPopper,
  Effekte: Sparkles,
};
/** Kurzer Name im Reiter (die Leiste ist schmal). */
const KURZ = { "In der Hand": "Hand", Oberkörper: "Körper", "Arme & Hände": "Arme", "Beine & Füße": "Beine", Spaßteile: "Spaß", "Nur für dich als Betreiber": "Chef" };
const MERK = "partykeller.umkleide"; // zuletzt offener Reiter (nur für diese Sitzung)

/**
 * @param {{ partyPrefs: object, onPartyPrefs: (teil: object) => void, skin: object, onBlob: (teil: object) => void,
 *   onZu: () => void, admin?: boolean, vip?: boolean, andenken?: Set<string>,
 *   onVip?: () => void, onOutfit?: (o: { skin: object, teile: object, stab: number, stabFarbe: number }) => void }} props
 *   skin/onBlob: der Blob selbst (Farbe, Gesicht, Muster, Hut, Outfit, Accessoire)
 *   andenken: Schlüssel der Andenken, die man hat (sonst stehen sie nicht in der Liste)
 *   onOutfit: ein gespeichertes Outfit anziehen (Blob und Sachen auf einmal)
 *   start: { platz, nr } — gleich gewählt (aus dem Laden „Anprobieren“); onProbe: das gewählte gesperrte Stück (oder
 *   null) zur Probe an der eigenen Figur zeigen
 */
export default function PartyUmkleide({ vip = false, partyPrefs, onPartyPrefs, skin, onBlob, onZu, admin = false, andenken = null, onVip, onOutfit, start = null, onProbe, monate = 0 }) {
  const besitz = useLadenBesitz("partykeller");
  const gruppen = useMemo(() => GRUPPEN.filter((g) => admin || !g.nurAdmin), [admin]);
  const reiterListe = useMemo(() => [{ id: "blob", name: "Blob", Icon: Smile }, ...gruppen.filter((g) => g.name !== "In der Hand").map((g) => ({ id: g.name, name: KURZ[g.name] || g.name, Icon: GRUPPEN_SYMBOL[g.name] || Star })), { id: "In der Hand", name: "Hand", Icon: Hand }, { id: "outfits", name: "Outfits", Icon: Save }], [gruppen]);
  const [reiter, setReiter] = useState(() => {
    const startGruppe = start && GRUPPEN.find((g) => g.plaetze.some(([platz]) => platz === start.platz));
    if (startGruppe) return startGruppe.name;
    try {
      return sessionStorage.getItem(MERK) || "Kopf";
    } catch {
      return "Kopf";
    }
  });
  const offen = reiterListe.some((r) => r.id === reiter) ? reiter : "Kopf";
  const waehle = (id) => {
    setReiter(id);
    setAuswahl(null);
    try {
      sessionStorage.setItem(MERK, id);
    } catch {
      /* nicht gemerkt */
    }
  };
  const [auswahl, setAuswahl] = useState(start); // { platz, nr } — ein gesperrtes Stück, dessen Weg unten steht
  // (das gewählte gesperrte Stück trägt man zur Probe; beim Schließen ist wieder alles wie vorher)
  useEffect(() => {
    onProbe?.(auswahl);
  }, [auswahl, onProbe]);
  useEffect(() => () => onProbe?.(null), [onProbe]);
  // aus dem Laden gekommen: die Kachel des Stücks ins Bild holen (sie kann weit unten im Reiter stehen)
  const wurzel = useRef(null);
  useEffect(() => {
    if (start) wurzel.current?.querySelector(".pk-uk-kachel.gewaehlt")?.scrollIntoView({ block: "center" });
  }, [start]);
  const [outfits, setOutfits] = useState(ladeOutfits);
  const [umbenennen, setUmbenennen] = useState(null); // Platz, dessen Name gerade getippt wird

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);

  const stand = (platz, nr) => stueckStand(platz, nr, { besitz, vip, admin, monate });
  // Andenken, die man (noch) nicht hat, und Sachen vom Ort, die man nicht gerade hält, stehen nicht in der Liste
  const zeigen = (platz, nr) => !versteckt(platz, nr, andenken, admin) && (!vomOrt(platz, nr) || partyPrefs.teile[platz] === nr);
  const darf = (platz, nr) => zeigen(platz, nr) && stand(platz, nr).art === "frei";
  const trage = (platz, nr) => {
    setAuswahl(null);
    onPartyPrefs({ teile: { ...partyPrefs.teile, [platz]: nr }, ...(platz === "ding" && nr ? { stab: 0 } : {}) });
  };
  const klick = (platz, nr) => {
    if (!nr || darf(platz, nr)) trage(platz, nr);
    else {
      setAuswahl({ platz, nr });
    }
  };
  const zufall = () => {
    setAuswahl(null);
    onPartyPrefs({ teile: zufallsOutfit(partyPrefs.teile, darf) });
  };
  // ── Outfits ──
  const platzFrei = (i) => vip || admin || i < OUTFIT_FREI;
  const outfitSpeichern = (i) => {
    const neu = outfits.map((o, k) => (k === i ? { name: o?.name || `Outfit ${i + 1}`, skin, stab: partyPrefs.stab, stabFarbe: partyPrefs.stabFarbe, teile: partyPrefs.teile } : o));
    speichereOutfits(neu);
    setOutfits(ladeOutfits());
  };
  const outfitName = (i, name) => {
    const neu = outfits.map((o, k) => (k === i && o ? { ...o, name } : o));
    speichereOutfits(neu);
    setOutfits(ladeOutfits());
  };
  const outfitAnziehen = (o) => {
    setAuswahl(null);
    // (was man inzwischen nicht mehr tragen darf — Pass ausgelaufen —, bleibt weg; der Server prüft es ohnehin)
    const teile = Object.fromEntries(Object.entries(o.teile).map(([platz, nr]) => [platz, nr && darf(platz, nr) ? nr : 0]));
    onOutfit?.({ skin: o.skin, teile, stab: o.stab, stabFarbe: o.stabFarbe });
  };

  const gruppe = gruppen.find((g) => g.name === offen);
  const sel = auswahl ? { ...auswahl, name: TEILE[auswahl.platz]?.[auswahl.nr - 1] || "", ...stand(auswahl.platz, auswahl.nr) } : null;

  return (
    <aside ref={wurzel} className="pk-tablet pk-umkleide pk-uk" role="dialog" aria-label="Umkleide">
      <header>
        <span className="pk-uk-titel">
          <b>Umkleide</b>
          <small>Im Bild gedrückt halten und ziehen dreht dich</small>
        </span>
        <div className="pk-uk-knoepfe">
          <button type="button" className="pk-t-btn pk-t-schmal" onClick={zufall} title="Ein Outfit aus allem, was du tragen kannst">
            <Dices size={15} /><span>Zufall</span>
          </button>
          <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" onClick={onZu}>
            <X size={15} /><span>Fertig</span>
          </button>
        </div>
      </header>
      <nav className="pk-uk-reiter" role="tablist" aria-label="Körperstellen">
        {reiterListe.map(({ id, name, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={offen === id} className={offen === id ? "an" : ""} onClick={() => waehle(id)}>
            <Icon size={17} aria-hidden="true" />
            <span>{name}</span>
          </button>
        ))}
      </nav>
      <div className="pk-umkleide-inhalt">
        {offen === "blob" && <BlobFelder skin={skin} onBlob={onBlob} />}

        {offen === "In der Hand" && (
          <section>
            <span className="pk-t-label">Leuchtstäbe · Taste L</span>
            <div className="pk-m-tupfer" role="radiogroup" aria-label="Leuchtstäbe">
              <button type="button" role="radio" aria-checked={!partyPrefs.stab} className={partyPrefs.stab ? "" : "an"} onClick={() => onPartyPrefs({ stab: 0 })} title="Keine" aria-label="Keine">
                <i className="pk-m-tupfer-ohne" />
              </button>
              {STAEBE.map((s, i) => (
                <button key={s.name} type="button" role="radio" aria-checked={partyPrefs.stab === i + 1} aria-label={s.name} title={s.name} className={partyPrefs.stab === i + 1 ? "an" : ""} onClick={() => onPartyPrefs({ stab: i + 1, stabFarbe: i + 1, ...(partyPrefs.teile.ding ? { teile: { ...partyPrefs.teile, ding: 0 } } : {}) })}>
                  <i className={s.farbe ? "" : "pk-m-stab-bunt"} style={s.farbe ? { background: s.farbe } : undefined} />
                </button>
              ))}
            </div>
          </section>
        )}

        {gruppe && gruppe.plaetze.map(([platz, label]) => (
          <section key={platz} className="pk-uk-platz">
            <span className="pk-t-label">{label}{platz === "ding" ? " · benutzen mit F" : ""}</span>
            <div className="pk-uk-kacheln" role="radiogroup" aria-label={label}>
              <button type="button" role="radio" aria-checked={!partyPrefs.teile[platz]} className={`pk-uk-kachel${partyPrefs.teile[platz] ? "" : " an"}`} onClick={() => klick(platz, 0)}>
                <span>Nichts</span>
              </button>
              {(TEILE[platz] || []).map((name, i) => {
                const nr = i + 1;
                if (!zeigen(platz, nr)) return null;
                const st = stand(platz, nr);
                const an = partyPrefs.teile[platz] === nr;
                const gewaehlt = auswahl?.platz === platz && auswahl?.nr === nr;
                return (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={an}
                    disabled={st.art === "ort"}
                    className={`pk-uk-kachel${an ? " an" : ""}${st.art !== "frei" ? " zu" : ""}${gewaehlt ? " gewaehlt" : ""}${andenkenVon(platz, nr) ? " andenken" : ""}`}
                    onClick={() => klick(platz, nr)}
                  >
                    <span>{name}</span>
                    {/* Haarfarben als Farbtupfer — der Name allein sagt bei „Platinblond“ wenig */}
                    {platz === "haarfarbe" && <i className="pk-uk-farbe" style={{ background: HAAR_FARBEN[nr - 1] }} aria-hidden="true" />}
                    {st.art === "kaufen" && (
                      <small className="pk-uk-preis">
                        <Lock size={11} aria-hidden="true" />{st.vip && vip ? "VIP" : kkText(st.preis)}
                      </small>
                    )}
                    {/* VIP-Band (Runde 63): an allem, was es nur mit dem Pass gibt — auch wer ihn hat, sieht es */}
                    {/* (als Wahrheitswert: treueAb gibt 0 zurück — eine nackte 0 zeigte React unter jedem Stück an) */}
                    {(st.art === "vip" || st.art === "treue" || (st.art === "frei" && (nurVip(platz, nr) || treueAb(platz, nr) > 0))) && <VipBand zu={st.art !== "frei"} klein />}
                    {/* Treue-Stück (Runde 60): kein Preis — es kommt mit den Monaten */}
                    {st.art === "treue" && (
                      <small className="pk-uk-preis pk-uk-vip">
                        <span>ab Monat {st.ab}</span>
                      </small>
                    )}
                    {an && <Check size={13} className="pk-uk-haken" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {offen === "outfits" && (
          <section className="pk-uk-outfits">
            <span className="pk-t-label">Gespeicherte Outfits</span>
            <p className="pk-t-leer">Speichere, was du gerade trägst — Blob, Party-Sachen und Leuchtstäbe —, und zieh es später mit einem Klick wieder an. {vip || admin ? `Mit deinem VIP-Pass hast du ${OUTFIT_PLAETZE} Plätze.` : `Ohne VIP-Pass hast du ${OUTFIT_FREI} Platz, mit Pass ${OUTFIT_PLAETZE}.`}</p>
            {outfits.map((o, i) => (
              <div key={i} className={`pk-uk-outfit${platzFrei(i) ? "" : " zu"}`}>
                {umbenennen === i && o ? (
                  <input
                    className="pk-t-feld"
                    autoFocus
                    maxLength={24}
                    defaultValue={o.name}
                    aria-label="Name des Outfits"
                    onBlur={(e) => {
                      outfitName(i, e.target.value);
                      setUmbenennen(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        setUmbenennen(null);
                      }
                    }}
                  />
                ) : (
                  <span className="pk-uk-outfit-name">
                    <b>{o ? o.name : `Platz ${i + 1}`}</b>
                    <small>{o ? `${Object.values(o.teile).filter((v) => v > 0).length} Stücke` : "leer"}</small>
                  </span>
                )}
                {platzFrei(i) ? (
                  <>
                    {o && umbenennen !== i && (
                      <button type="button" className="pk-t-rund pk-t-klein" onClick={() => setUmbenennen(i)} aria-label="Umbenennen" title="Umbenennen">
                        <Pencil size={13} />
                      </button>
                    )}
                    <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => outfitSpeichern(i)} title={o ? "Mit dem überschreiben, was du gerade trägst" : "Was du gerade trägst, hier speichern"}>
                      <Save size={14} /><span>{o ? "Überschreiben" : "Speichern"}</span>
                    </button>
                    {o && (
                      <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" onClick={() => outfitAnziehen(o)}>
                        <Shirt size={14} /><span>Anziehen</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button type="button" className="pk-t-btn pk-t-schmal pk-uk-vipknopf" onClick={() => onVip?.()}>
                    <Gem size={14} /><span>mit VIP-Pass</span>
                  </button>
                )}
              </div>
            ))}
          </section>
        )}
      </div>

      {/* unten: wie man an das gewählte gesperrte Stück kommt (kaufen mit Kronkorken oder Geld, VIP-Pass) */}
      {sel && (
        <KaufLeiste
          key={`${sel.platz}-${sel.nr}`}
          name={sel.name}
          artikelId={ladenStueck(sel.platz, sel.nr)?.id || null}
          stand={sel}
          vip={vip}
          monate={monate}
          probe={!!onProbe}
          onGekauft={() => trage(sel.platz, sel.nr)}
          onVip={onVip}
          onZu={() => setAuswahl(null)}
        />
      )}
    </aside>
  );
}
