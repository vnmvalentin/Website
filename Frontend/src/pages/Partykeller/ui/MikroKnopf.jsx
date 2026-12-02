// ui/MikroKnopf.jsx — das Mikrofon unten links im Bild, solange der Sprachchat läuft (seit 26.11.2026; vorher ein
// kleines Schild „Mikrofon an“).
//
// Ein runder Knopf, in dem der Pegel des eigenen Mikrofons von unten her steigt — man sieht also, ob etwas ankommt,
// auch wenn einen gerade niemand hört. Der Rand sagt, ob man zu hören ist: grün = man spricht, hell = offen,
// rot = stumm, gestrichelt = Push-to-talk wartet auf die Taste. Daneben steht nur, was man wissen muss („T halten“).
//
// Klick: stumm schalten (bei gefangener Maus kommt man mit Esc an den Zeiger). Mit Push-to-talk ist der Knopf selbst
// die Taste: gedrückt halten — so geht es auch am Handy.
import React, { useEffect, useRef } from "react";
import { Mic, MicOff } from "lucide-react";
import { pegelAnzeige } from "../sprach.js";

/**
 * @param {{ stumm: boolean, ptt: boolean, haelt: boolean, taste: string, test: boolean, spricht: boolean,
 *   pegel: () => number, onStumm: () => void, onHalten: (an: boolean) => void }} props
 *   pegel: Effektivwert des Mikrofons gerade (0 … 1)
 */
export default function MikroKnopf({ stumm, ptt, haelt, taste, test, spricht, pegel, onStumm, onHalten }) {
  const fuellung = useRef(null);
  const pegelRef = useRef(pegel);
  pegelRef.current = pegel;
  // der Pegel läuft an React vorbei direkt in die Höhe der Füllung (jedes Bild)
  useEffect(() => {
    let lauf = 0;
    let weich = 0;
    const bild = () => {
      const soll = pegelAnzeige(pegelRef.current());
      weich = soll > weich ? soll : weich + (soll - weich) * 0.18; // schnell hoch, langsam herunter
      if (fuellung.current) fuellung.current.style.transform = `scaleY(${weich.toFixed(3)})`;
      lauf = requestAnimationFrame(bild);
    };
    lauf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(lauf);
  }, []);

  const wartet = ptt && !haelt && !stumm;
  const zustand = test ? "test" : stumm ? "stumm" : wartet ? "wartet" : spricht ? "spricht" : "offen";
  const text = test ? "Selbsttest — nur du hörst dich" : stumm ? "stumm" : wartet ? "halten zum Sprechen" : null;
  const titel = test ? "Selbsttest läuft: Die anderen hören dich gerade nicht" : stumm ? "Mikrofon stumm — Klick schaltet es wieder ein" : ptt ? `Push-to-talk: ${taste} halten (oder diesen Knopf)` : "Mikrofon an — Klick schaltet es stumm";
  return (
    <div className={`pk-mk pk-mk-${zustand}`}>
      <button
        type="button"
        className="pk-mk-knopf"
        aria-label={titel}
        aria-pressed={!stumm}
        title={titel}
        onClick={() => {
          if (!ptt || stumm) onStumm();
        }}
        onPointerDown={(e) => {
          if (!ptt || stumm) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onHalten(true);
        }}
        onPointerUp={() => ptt && onHalten(false)}
        onPointerCancel={() => ptt && onHalten(false)}
      >
        <i ref={fuellung} aria-hidden="true" />
        {stumm ? <MicOff size={22} /> : <Mic size={22} />}
      </button>
      {(text || (ptt && !stumm && !test)) && (
        <span className="pk-mk-text" role="status">
          {ptt && !stumm && !test && <kbd>{taste}</kbd>}
          {text && <span>{text}</span>}
        </span>
      )}
    </div>
  );
}
