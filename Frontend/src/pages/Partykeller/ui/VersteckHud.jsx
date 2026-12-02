// ui/VersteckHud.jsx — Anzeige beim Verstecken im Dunkeln (Runde 59, ../verstecken.js): oben die Lage der Runde (wer
// sucht, wie viele noch versteckt sind, Restzeit), für den Sucher beim Verstecken ein schwarzes Bild mit Countdown,
// am Ende das Ergebnis. Die Uhr läuft aus der Serverzeit (versatz).
import React, { useEffect, useState } from "react";
import { mutigster, restSek, rolle, stand, uhr } from "../verstecken.js";

/**
 * @param {{ v: object|null, ich: number, namen: Map<number,string>, versatz: { current: number }, pfiffAb: number }} props
 *   pfiffAb: ab wann man wieder pfeifen darf (Serverzeit ms; 0 = gleich)
 */
export default function VersteckHud({ v, ich, namen, versatz, pfiffAb = 0 }) {
  const [, setTick] = useState(0);
  // (nur für die, die an der Tafel stehen bzw. mitspielen — wer nicht teilnimmt, sieht von der Runde nichts, Runde 61)
  const aktiv = !!v && Array.isArray(v.leute) && v.leute.includes(ich);
  useEffect(() => {
    if (!aktiv) return undefined;
    const i = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(i);
  }, [aktiv]);
  if (!aktiv) return null;
  const jetzt = Date.now() + (versatz?.current || 0);
  const name = (id) => namen.get(id) || "Gast";
  const meine = rolle(v, ich);
  const rest = restSek(v, jetzt);
  const st = stand(v);
  if (v.phase === "offen") {
    return (
      <div className="sa-panel pk-vs-hud" role="status">
        <b>Verstecken im Dunkeln</b>
        <span>{v.eroeffner === ich ? "Du startest an der Tafel, sobald alle dabei sind." : `Du bist dabei — ${name(v.eroeffner)} startet an der Tafel.`}</span>
      </div>
    );
  }
  if (v.phase === "ende") {
    const e = v.ergebnis || {};
    const mut = mutigster(v);
    const was = e.gewinner === "sucher" ? `${name(e.sucher)} hat alle gefunden!` : e.gewinner === "versteckte" ? `${e.von - e.gefunden} von ${e.von} blieben unentdeckt!` : "Die Runde ist vorbei.";
    // (das Ergebnis steht die ersten Sekunden groß im Bild, danach nur noch an der Tafel)
    if (jetzt - v.ab > 9000) return null;
    return (
      <div className="pk-vs-ende" role="status">
        <b>Licht an!</b>
        <span>{was}</span>
        {mut && <small>{`Am mutigsten: ${name(mut.id)} (${mut.zahl}× gepfiffen)`}</small>}
      </div>
    );
  }
  if (meine === "sucher" && v.phase === "verstecken") {
    return (
      <div className="pk-vs-blind" role="status">
        <b>{rest}</b>
        <span>Du suchst! Augen zu — die anderen verstecken sich.</span>
        <small>Danach findest du sie mit der Taschenlampe: Wen du lange genug anleuchtest, der ist gefunden.</small>
      </div>
    );
  }
  let zeile;
  if (meine === "sucher") zeile = `Du suchst · noch ${st.noch} von ${st.von} versteckt · ${uhr(rest)}`;
  else if (meine === "versteckt" && v.phase === "verstecken") zeile = `Versteck dich! Noch ${rest} s · ${name(v.sucher)} sucht gleich`;
  else if (meine === "versteckt") {
    const warte = Math.max(0, Math.ceil((pfiffAb - jetzt) / 1000));
    zeile = `Versteckt · noch ${st.noch} von ${st.von} · ${uhr(rest)} · ${warte ? `pfeifen in ${warte} s` : "P: pfeifen"}`;
  } else if (meine === "gefunden") zeile = `Gefunden — du schaust zu · noch ${st.noch} von ${st.von} versteckt · ${uhr(rest)}`;
  else return null;
  return (
    <div className="sa-panel pk-vs-hud" role="status">
      <span>{zeile}</span>
    </div>
  );
}
