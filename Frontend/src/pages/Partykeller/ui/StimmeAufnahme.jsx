// ui/StimmeAufnahme.jsx — eigene Aufnahme für die Peitsche, nur mit VIP-Pass (../stimme.js).
// Seit Runde 80 ein Knopf rechts in der Karte „Du“ auf dem Startbildschirm des Menü-Tablets (Nutzer 4.12.2026: „den
// Peitschen-Sound aus VIP nehmen und irgendwo im Profil oben als Button hinzufügen“). Vorher oben im Reiter „VIP“,
// davor ganz unten unter „Ton“.
import React, { useEffect, useRef, useState } from "react";
import { Mic, Play, Trash2 } from "lucide-react";
import { STIMME, eigeneStimme, kannAufnehmen, merkeStimme, nimmAuf } from "../stimme.js";
import * as sound from "../../Spieleabend/sound.js";
import VipBand from "./VipBand.jsx";

/**
 * @param {{ vip: boolean, onStimme: (daten: string|null) => void, onLaeuft?: (an: boolean) => void, onVip?: () => void }} props
 *   onStimme: neue Aufnahme (oder gelöscht) → an den Saal (pk:stimme)
 *   onLaeuft: die Aufnahme beginnt (Vorlauf) bzw. ist fertig — die Seite stellt solange die Musik stumm
 *   onVip: ohne Pass geklickt — das Menü öffnet die App „VIP“
 */
export default function StimmeAufnahme({ vip, onStimme, onLaeuft, onVip }) {
  const [daten, setDaten] = useState(() => eigeneStimme());
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  // Zeitbalken (Nutzer 29.11.2026: „einen genauen Zeitbalken, damit man sieht, wie lange man Zeit hat“): Vorlauf 3-2-1
  // ohne Mikrofon, dann der Balken über STIMME.ms, gezeichnet per requestAnimationFrame direkt am Element
  const [vorlauf, setVorlauf] = useState(0);
  const balken = useRef(null);
  const rest = useRef(null);
  const ab = useRef(null);
  useEffect(() => {
    if (!laeuft) return undefined;
    let id = 0;
    const schritt = () => {
      if (ab.current !== null && balken.current) {
        const p = Math.min(1, (performance.now() - ab.current) / STIMME.ms);
        balken.current.style.transform = `scaleX(${p})`;
        if (rest.current) rest.current.textContent = `noch ${((STIMME.ms * (1 - p)) / 1000).toFixed(1).replace(".", ",")} s`;
      }
      id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
  }, [laeuft]);
  const aufnehmen = async () => {
    setFehler("");
    setLaeuft(true);
    ab.current = null;
    onLaeuft?.(true);
    try {
      for (let s = 3; s > 0; s -= 1) {
        setVorlauf(s);
        await new Promise((r) => setTimeout(r, 700));
      }
      setVorlauf(0);
      const d = await nimmAuf(STIMME.ms, (t) => { ab.current = t; });
      merkeStimme(d);
      setDaten(d);
      onStimme(d);
      sound.eigeneAufnahme(d);
    } catch (e) {
      setFehler(e?.name === "NotAllowedError" ? "Das Mikrofon wurde nicht erlaubt." : "Die Aufnahme hat nicht geklappt.");
    } finally {
      setLaeuft(false);
      setVorlauf(0);
      onLaeuft?.(false);
    }
  };
  const loeschen = () => {
    merkeStimme(null);
    setDaten(null);
    onStimme(null);
  };
  const geht = kannAufnehmen();
  const zeile = vorlauf ? `Musik aus · gleich … ${vorlauf}` : !vip ? "mit VIP-Pass" : daten ? "deine Aufnahme · neu aufnehmen" : "selbst aufnehmen";
  const titel = !vip
    ? "Dein eigenes Stöhnen bei der Peitsche gibt es mit dem VIP-Pass."
    : !geht
      ? "Dein Browser kann hier nicht aufnehmen."
      : `Dein Stöhnen, wenn dich jemand mit der Peitsche trifft: ${STIMME.ms / 1000} Sekunden ab dem Klick. Vorher zählt es von 3 herunter, die Musik ist solange aus.`;
  return (
    <div className="pk-m-peitsche">
      <div className="pk-m-peitsche-knoepfe">
        <button
          type="button"
          className={`pk-t-btn pk-m-peitsche-haupt${laeuft ? " an" : ""}${vip ? "" : " pk-vipzu"}`}
          // (während der Aufnahme nicht gesperrt — gesperrte Knöpfe sind blass, der Zeitbalken wäre kaum zu sehen; ein
          // zweiter Klick tut dann einfach nichts)
          disabled={vip && !geht}
          aria-busy={laeuft || undefined}
          aria-disabled={!vip || undefined}
          onClick={!vip ? onVip : laeuft ? undefined : aufnehmen}
          title={titel}
        >
          <Mic size={15} aria-hidden="true" />
          <span>
            <b>Peitschen-Stöhnen</b>
            {/* während der Aufnahme: „noch 2,4 s“ — den Text schreibt der Zeitbalken oben direkt in das leere span */}
            <small>{laeuft && !vorlauf ? <span ref={rest}>nimmt auf</span> : zeile}</small>
          </span>
          {/* Zeitbalken unten im Knopf (die Karte „Du“ soll beim Aufnehmen nicht wachsen) */}
          {laeuft && <i className="pk-m-peitsche-spur" aria-hidden="true"><i ref={balken} /></i>}
          {!vip && <VipBand zu klein />}
        </button>
        {daten && !laeuft && (
          <>
            <button type="button" className="pk-t-btn pk-m-peitsche-klein" onClick={() => sound.eigeneAufnahme(daten)} aria-label="Aufnahme anhören" title="Anhören">
              <Play size={15} />
            </button>
            <button type="button" className="pk-t-btn pk-m-peitsche-klein" onClick={loeschen} aria-label="Aufnahme löschen" title="Löschen — dann hört man wieder das Stöhnen aus dem Spiel">
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
      {laeuft && <span className="sr-only" role="status" aria-live="polite">{vorlauf ? `Musik ist aus — Aufnahme in ${vorlauf}` : "Nimmt auf"}</span>}
      {fehler && <small className="pk-t-warn" role="alert">{fehler}</small>}
    </div>
  );
}
