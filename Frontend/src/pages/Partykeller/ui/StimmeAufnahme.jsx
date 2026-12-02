// ui/StimmeAufnahme.jsx — eigene Aufnahme für die Peitsche im Menü (Reiter „VIP“, oben), nur mit VIP-Pass (../stimme.js).
import React, { useEffect, useRef, useState } from "react";
import { Mic, Play, Trash2 } from "lucide-react";
import { STIMME, eigeneStimme, kannAufnehmen, merkeStimme, nimmAuf } from "../stimme.js";
import * as sound from "../../Spieleabend/sound.js";

/**
 * @param {{ vip: boolean, onStimme: (daten: string|null) => void, onLaeuft?: (an: boolean) => void }} props
 *   onStimme: neue Aufnahme (oder gelöscht) → an den Saal (pk:stimme)
 *   onLaeuft: die Aufnahme beginnt (Vorlauf) bzw. ist fertig — die Seite stellt solange die Musik stumm
 */
export default function StimmeAufnahme({ vip, onStimme, onLaeuft }) {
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
  return (
    <section>
      <span className="pk-t-label">Dein Stöhnen bei der Peitsche{vip ? "" : " · VIP"}</span>
      <div className="pk-m-zeile">
        <button type="button" className={`pk-t-btn${laeuft ? " an" : ""}`} disabled={!vip || laeuft || !kannAufnehmen()} onClick={aufnehmen} title={vip ? `${STIMME.ms / 1000} Sekunden ab dem Klick` : "Mit VIP-Pass"}>
          <Mic size={15} /><span>{vorlauf ? `Gleich … ${vorlauf}` : laeuft ? "Nimmt auf" : daten ? "Neu aufnehmen" : "Aufnehmen"}</span>
        </button>
        {daten && (
          <>
            <button type="button" className="pk-t-btn" onClick={() => sound.eigeneAufnahme(daten)} title="Anhören">
              <Play size={15} /><span>Anhören</span>
            </button>
            <button type="button" className="pk-t-btn" onClick={loeschen} title="Aufnahme löschen — dann hört man wieder das Stöhnen aus dem Spiel">
              <Trash2 size={15} /><span>Löschen</span>
            </button>
          </>
        )}
      </div>
      {laeuft && (
        <div className="pk-m-aufnahme" role="status" aria-live="polite">
          <div className="pk-m-aufnahme-spur"><i ref={balken} /></div>
          <span ref={rest}>{vorlauf ? `Musik ist aus — los geht's in ${vorlauf}` : ""}</span>
        </div>
      )}
      {!laeuft && <p className="pk-m-hinweis">{STIMME.ms / 1000} Sekunden. Vorher zählt es von 3 herunter, die Musik ist solange aus.</p>}
      {fehler && <p className="pk-m-hinweis">{fehler}</p>}
    </section>
  );
}
