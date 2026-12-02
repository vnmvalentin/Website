// ui/AussehenFelder.jsx — Leuchtstäbe und Party-Sachen wählen. Zweimal im Einsatz: im Menü (Reiter „Aussehen“, je
// Platz ein Auswahlfeld — kompakt) und in der Umkleide im Saal (je Stück ein Knopf — dort sieht man sich dabei von
// vorn und probiert schnell durch). Listen: ../staebe.js, ../teile.js; gemerkt wird in ../prefs.js.
import React from "react";
import { STAEBE } from "../staebe.js";
import { GRUPPEN, LADEN, TEILE, ladenStueck, nurVip, vomOrt as ortsStueck } from "../teile.js";
import { treueAb } from "../treue.js";
import { useLadenBesitz } from "../../../utils/ladenBesitz.js";
import { kkText } from "../../../config/kronkorken.js";

/**
 * @param {{ partyPrefs: { stab: number, teile: object }, onPartyPrefs: (teil: object) => void, knoepfe?: boolean, admin?: boolean }} props
 *   knoepfe: jedes Stück als eigener Knopf (Umkleide) statt eines Auswahlfelds je Platz (Menü)
 *   admin: der Betreiber der Seite sieht zusätzlich seine eigenen Outfits
 *   vip: mit VIP-Pass lassen sich auch die VIP-Stücke wählen — ohne stehen sie gesperrt in der Liste („· VIP“)
 *   kurz: nur Leuchtstäbe und die Sache in der Hand (Menü seit Runde 53 — alles andere steht in der Umkleide)
 * Stücke aus dem Laden (../teile.js LADEN, Kronkorken) stehen mit Preis in der Liste und lassen sich wählen, sobald
 * man sie gekauft hat; der Laden öffnet sich dafür in einem neuen Tab (der Saal bleibt offen).
 */
export default function AussehenFelder({ partyPrefs, onPartyPrefs, knoepfe = false, admin = false, vip = false, kurz = false, monate = 0 }) {
  const besitz = useLadenBesitz("partykeller");
  const fehltImLaden = (platz, nr) => !admin && !!ladenStueck(platz, nr) && !besitz.has(ladenStueck(platz, nr).id);
  // Treue-Stücke (Runde 60): nur ab ihrem Monat mit VIP-Pass (monate: 0 ohne Pass)
  const zuFrueh = (platz, nr) => !admin && treueAb(platz, nr) > monate;
  const gesperrt = (platz, nr) => (!vip && nurVip(platz, nr)) || fehltImLaden(platz, nr) || zuFrueh(platz, nr);
  const zusatz = (platz, nr) => (treueAb(platz, nr) ? ` · VIP ab Monat ${treueAb(platz, nr)}` : nurVip(platz, nr) && !vomOrt(platz, nr) ? " · VIP" : fehltImLaden(platz, nr) ? ` · ${kkText(ladenStueck(platz, nr).preis)}` : "");
  // Kippe, Peitsche, Handschellen gibt es nur an ihrem Ort (Aschenbecher, Gestell im roten Zimmer), Kuscheltiere nur aus
  // dem Greifautomaten: in der Liste stehen sie nur, solange man eins davon in der Hand hat — wählen lassen sie sich nicht
  // (die Ledermaske hängt im roten Zimmer am Haken — für sie gilt dasselbe am Platz „Kopf“)
  const zeigen = (platz, nr) => !ortsStueck(platz, nr) || partyPrefs.teile[platz] === nr;
  const vomOrt = (platz, nr) => ortsStueck(platz, nr);
  // ein Stück wählen (0 = nichts); eine Sache in der Hand legt die Leuchtstäbe weg
  const trage = (platz, nr) => onPartyPrefs({ teile: { ...partyPrefs.teile, [platz]: nr }, ...(platz === "ding" && nr ? { stab: 0 } : {}) });
  return (
    <>
      <section>
        <span className="pk-t-label">Leuchtstäbe · Taste L</span>
        {/* nur Farbtupfer: der Name steht als Tooltip daran */}
        <div className="pk-m-tupfer" role="radiogroup" aria-label="Leuchtstäbe">
          <button type="button" role="radio" aria-checked={!partyPrefs.stab} className={partyPrefs.stab ? "" : "an"} onClick={() => onPartyPrefs({ stab: 0 })} title="Keine" aria-label="Keine">
            <i className="pk-m-tupfer-ohne" />
          </button>
          {STAEBE.map((s, i) => (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={partyPrefs.stab === i + 1}
              aria-label={s.name}
              title={s.name}
              className={partyPrefs.stab === i + 1 ? "an" : ""}
              onClick={() => onPartyPrefs({ stab: i + 1, stabFarbe: i + 1, ...(partyPrefs.teile.ding ? { teile: { ...partyPrefs.teile, ding: 0 } } : {}) })}
            >
              <i className={s.farbe ? "" : "pk-m-stab-bunt"} style={s.farbe ? { background: s.farbe } : undefined} />
            </button>
          ))}
        </div>
      </section>
      {GRUPPEN.filter((g) => (admin || !g.nurAdmin) && (!kurz || g.name === "In der Hand")).map((g) => (
        <section key={g.name}>
          <span className="pk-t-label">{g.name}{g.name === "In der Hand" ? " · benutzen mit F" : ""}</span>
          {knoepfe ? (
            g.plaetze.map(([platz, name]) => (
              <div key={platz} className="pk-m-stuecke" role="radiogroup" aria-label={name}>
                {g.plaetze.length > 1 && <span>{name}</span>}
                <button type="button" role="radio" aria-checked={!partyPrefs.teile[platz]} className={partyPrefs.teile[platz] ? "" : "an"} onClick={() => trage(platz, 0)}>
                  <span>Nichts</span>
                </button>
                {TEILE[platz].map((stueck, i) => zeigen(platz, i + 1) && (
                  <button key={stueck} type="button" role="radio" aria-checked={partyPrefs.teile[platz] === i + 1} className={`${partyPrefs.teile[platz] === i + 1 ? "an" : ""}${nurVip(platz, i + 1) ? " pk-m-vipstueck" : ""}`} disabled={gesperrt(platz, i + 1) || vomOrt(platz, i + 1)} title={zuFrueh(platz, i + 1) ? `Gibt es ab dem ${treueAb(platz, i + 1)}. Monat mit VIP-Pass` : fehltImLaden(platz, i + 1) ? "Im Laden für Kronkorken" : gesperrt(platz, i + 1) ? "Mit VIP-Pass" : undefined} onClick={() => trage(platz, i + 1)}>
                    <span>{stueck}{zusatz(platz, i + 1)}</span>
                  </button>
                ))}
              </div>
            ))
          ) : (
            // je Platz ein Auswahlfeld statt einer Reihe von Knöpfen: elf Plätze passen so auf einen Blick
            <div className="pk-m-plaetze">
              {g.plaetze.map(([platz, name]) => (
                <label key={platz} className={partyPrefs.teile[platz] ? "an" : ""}>
                  <span>{name}</span>
                  <select className="pk-t-wahl" value={partyPrefs.teile[platz] || 0} onChange={(e) => trage(platz, Number(e.target.value))}>
                    <option value={0}>Nichts</option>
                    {TEILE[platz].map((stueck, i) => zeigen(platz, i + 1) && (
                      <option key={stueck} value={i + 1} disabled={gesperrt(platz, i + 1) || vomOrt(platz, i + 1)}>{stueck}{zusatz(platz, i + 1)}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {/* unter der Kleidung: wo es die Stücke mit Preis gibt (nur, solange noch eins fehlt) */}
          {g.plaetze.some(([platz]) => Object.keys(LADEN[platz] || {}).some((nr) => fehltImLaden(platz, Number(nr)))) && (
            <a className="pk-m-laden" href="/laden#designs-partykeller" target="_blank" rel="noopener">
              <span>Stücke mit Preis gibt es im Laden für Kronkorken — die sammelst du beim Spielen.</span>
            </a>
          )}
        </section>
      ))}
    </>
  );
}
