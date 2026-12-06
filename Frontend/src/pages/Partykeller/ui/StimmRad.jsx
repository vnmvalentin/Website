// ui/StimmRad.jsx — das Stimm-Rad (Runde 86, Nutzer 4.12.2026: „den Stimmfilter dort [im Tablet] rausnehmen und auf
// eine Taste packen wie die Tänze zur Auswahl“). Die sechs Stimm-Effekte im Kreis um die Bildmitte; Taste J oder am
// Handy der Knopf „Stimme“ öffnet es. Ein Klick oder 1–6 wählt, J und Esc schließen. Bis Runde 85 stand die Auswahl
// auf dem Startbildschirm des Tablets (M) — dort ist jetzt Platz für die VIP-Karte.
//
// Die Effekte gehören zum VIP-Pass (sprach.js filterFuer): Ohne Pass tragen alle außer „Normal“ das VIP-Band mit
// Schloss, ein Klick darauf öffnet das Menü bei der App „VIP“. In der Mitte steht der gewählte Effekt (oder der unter
// dem Zeiger) mit einem Satz, wie er klingt (../stimmEffekt.js); darunter „Selbst anhören“ (die eigene Stimme mit dem
// Effekt — hört sonst niemand) und, solange der Sprachchat aus ist, der Knopf zum Einschalten.
import React, { useEffect, useRef, useState } from "react";
import { Gem, Headphones, Mic } from "lucide-react";
import { FILTER, filterId } from "../sprach.js";
import { effekt } from "../stimmEffekt.js";
import VipBand from "./VipBand.jsx";
import "./stimmRad.css";

/**
 * @param {{ klein: boolean, aktuell: string, vip: boolean, sprachAn: boolean, test: boolean, onWahl: (id: string) => void,
 *   onVip: () => void, onSprach: () => void, onTest: (an: boolean) => void, onZu: () => void }} props
 *   klein: Bedienung mit dem Finger (Kasten statt Rad, keine Tasten); aktuell: der gemerkte Effekt (läuft nur mit Pass);
 *   test: „Selbst anhören“ läuft; onSprach: Sprachchat einschalten
 */
export default function StimmRad({ klein, aktuell, vip, sprachAn, test, onWahl, onVip, onSprach, onTest, onZu }) {
  const [zeiger, setZeiger] = useState(null); // Effekt unter dem Mauszeiger
  const an = vip ? filterId(aktuell) : "normal";
  const zu = (id) => !vip && id !== "normal";
  const waehle = (id) => (zu(id) ? onVip() : onWahl(id));
  const waehleRef = useRef(waehle);
  waehleRef.current = waehle;
  // J und Esc schließen, 1–6 wählen (die Szene ist pausiert, solange das Rad offen ist — sie sieht die Tasten nicht)
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.key.toLowerCase();
      if (t === "escape" || t === "j") {
        e.preventDefault();
        e.stopPropagation();
        onZu();
        return;
      }
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= FILTER.length) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) waehleRef.current(FILTER[n - 1].id);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  // „Selbst anhören“ gehört zum Rad: Geht es zu, ist der Test vorbei
  const testAus = useRef(onTest);
  testAus.current = onTest;
  useEffect(() => () => testAus.current?.(false), []);

  const zeigt = effekt(zeiger || an);
  const zeigtZu = zu(zeigt.id);
  const ZeigtIcon = zeigt.Icon;
  const stand = zeiger
    ? zeigtZu ? "Mit VIP-Pass" : zeiger === an ? "Läuft schon" : klein ? "Tipp wählt" : "Klick wählt"
    : sprachAn ? "So hören dich die anderen" : "Wirkt, sobald dein Sprachchat an ist";

  const feld = (f, i) => {
    const e = effekt(f.id);
    const Icon = e.Icon;
    const gesperrt = zu(f.id);
    return (
      <button
        key={f.id}
        type="button"
        className={`sa-rad-feld pk-stimm-feld${an === f.id ? " pk-stimm-an" : ""}${gesperrt ? " pk-vipzu" : ""}`}
        aria-pressed={an === f.id}
        aria-label={gesperrt ? `${e.name} (mit VIP-Pass)` : e.name}
        title={gesperrt ? "Mit VIP-Pass" : e.text}
        style={klein ? undefined : lage(i)}
        onPointerEnter={() => setZeiger(f.id)}
        onPointerLeave={() => setZeiger(null)}
        onFocus={() => setZeiger(f.id)}
        onBlur={() => setZeiger(null)}
        onClick={() => waehle(f.id)}
      >
        {!klein && <kbd>{i + 1}</kbd>}
        <Icon size={klein ? 20 : 24} aria-hidden="true" />
        <span>{e.name}</span>
        {f.id !== "normal" && <VipBand zu={gesperrt} klein />}
      </button>
    );
  };

  const fuss = (
    <div className="pk-stimm-fuss">
      {!vip ? (
        <>
          <small>Die fünf Effekte gehören zum VIP-Pass.</small>
          <button type="button" className="sa-btn sa-btn-sm pk-stimm-vip" onClick={onVip}>
            <Gem size={14} /><span>VIP-Pass ansehen</span>
          </button>
        </>
      ) : (
        <div className="pk-tanz-zeile">
          <button type="button" className={`sa-btn sa-btn-sm${test ? "" : " sa-btn-ghost"}`} aria-pressed={test} onClick={() => onTest(!test)} title="Du hörst dich selbst mit dem Effekt. Solange hört dich sonst niemand.">
            <Headphones size={14} /><span>{test ? "Anhören beenden" : "Selbst anhören"}</span>
          </button>
          {!sprachAn && (
            <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onSprach}>
              <Mic size={14} /><span>Sprachchat an</span>
            </button>
          )}
        </div>
      )}
      {vip && test && <small>Du hörst dich jetzt selbst — wähl ruhig weiter, das Rad bleibt offen.</small>}
    </div>
  );

  // am Handy: kein Rad, sondern ein Kasten mit drei Spalten (wie die Tänze)
  if (klein) {
    return (
      <div className="sa-rad" role="dialog" aria-label="Stimm-Effekt" onPointerDown={(e) => e.target === e.currentTarget && onZu()}>
        <div className="pk-tanz-kasten pk-stimm-kasten">
          <b className="pk-stimm-titel">Stimm-Effekt</b>
          <div className="pk-stimm-gitter">{FILTER.map(feld)}</div>
          <p className="pk-stimm-satz">
            <b>{zeigt.name}</b>
            <span>{zeigt.text}</span>
            <small>{stand}</small>
          </p>
          {fuss}
        </div>
      </div>
    );
  }
  return (
    <div className="sa-rad pk-stimmrad" role="dialog" aria-label="Stimm-Effekt" onPointerDown={(e) => e.target === e.currentTarget && onZu()}>
      <div className="sa-rad-kreis">
        <i className="pk-tanz-ring pk-stimm-ring" style={{ width: RX * 2, height: RY * 2 }} aria-hidden="true" />
        {FILTER.map(feld)}
        <div className={`pk-stimm-mitte${zeigtZu ? " zu" : ""}`} aria-live="polite">
          <ZeigtIcon size={30} aria-hidden="true" />
          <b>{zeigt.name}</b>
          <span>{zeigt.text}</span>
          <small>{stand}</small>
        </div>
        {fuss}
        <p className="pk-stimm-tasten"><kbd>1</kbd>–<kbd>6</kbd> wählen · <kbd>J</kbd> oder <kbd>Esc</kbd> schließt</p>
      </div>
    </div>
  );
}

// Oval wie beim Tänze-Rad: sechs Felder, das erste oben in der Mitte
const RX = 236;
const RY = 172;
function lage(i) {
  const w = (i / FILTER.length) * Math.PI * 2;
  return { transform: `translate(${Math.round(Math.sin(w) * RX)}px, ${Math.round(-Math.cos(w) * RY)}px) translate(-50%, -50%)` };
}
