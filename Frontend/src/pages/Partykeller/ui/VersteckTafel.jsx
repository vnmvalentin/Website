// ui/VersteckTafel.jsx — die Tafel fürs Verstecken im Dunkeln (Runde 59, ../verstecken.js): wer dabei ist und was man
// gerade tun kann — eröffnen, mitmachen, aussteigen, starten (nur wer eröffnet hat), schließen. Wie die Karte an der Bar
// (BarKarte.jsx); E oder Esc schließt.
import React, { useEffect } from "react";
import { VERSTECK, laeuft, rolle, stand } from "../verstecken.js";

/**
 * @param {{ v: object|null, ich: number, namen: Map<number,string>, onAktion: (art: string) => void, onZu: () => void }} props
 *   v: Saalstand.versteck
 */
export default function VersteckTafel({ v, ich, namen, onAktion, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const name = (id) => namen.get(id) || "Gast";
  const meine = rolle(v, ich);
  const eroeffner = v?.phase === "offen" && v.eroeffner === ich;
  const knopf = (art, text, haupt = false) => (
    <button key={art} type="button" className={`sa-btn sa-btn-sm${haupt ? "" : " sa-btn-ghost"}`} onClick={() => onAktion(art)}>
      <span>{text}</span>
    </button>
  );
  let text;
  let knoepfe = [];
  if (!v || v.phase === "ende") {
    text = `Einer sucht mit der Taschenlampe, die anderen verstecken sich — überall im Club, nur nicht in den VIP-Bereichen. ${Math.round(VERSTECK.verstecktMs / 1000)} Sekunden verstecken, ${Math.round(VERSTECK.suchMs / 60000)} Minuten suchen. Versteckte können mit P pfeifen: Das verrät sie, zählt aber als Mut-Punkt.`;
    knoepfe = [knopf("eroeffnen", "Runde eröffnen", true)];
  } else if (v.phase === "offen") {
    text = eroeffner ? `Du hast eröffnet. Starte, sobald alle dabei sind (mindestens ${VERSTECK.min}).` : `${name(v.eroeffner)} hat eröffnet und startet die Runde.`;
    if (eroeffner) knoepfe = [knopf("starten", v.leute.length >= VERSTECK.min ? "Runde starten" : `Starten (noch ${VERSTECK.min - v.leute.length} mehr)`, v.leute.length >= VERSTECK.min), knopf("schliessen", "Tafel schließen")];
    else if (meine) knoepfe = [knopf("aussteigen", "Doch nicht mitmachen")];
    else knoepfe = [knopf("mitmachen", "Mitmachen", true)];
  } else if (laeuft(v)) {
    const st = stand(v);
    text = `${name(v.sucher)} sucht. Noch ${st.noch} von ${st.von} versteckt.`;
    if (meine) knoepfe = [knopf("aussteigen", "Aussteigen")];
  }
  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label="Verstecken im Dunkeln"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-bar-karte pk-vs-tafel">
        <b>Verstecken im Dunkeln</b>
        <p>{text}</p>
        {v && v.phase !== "ende" && v.leute.length > 0 && (
          <ul className="pk-vs-liste" aria-label="Dabei">
            {v.leute.map((id) => (
              <li key={id}>
                <span>{name(id)}</span>
                {id === v.eroeffner && v.phase === "offen" && <small>eröffnet</small>}
                {id === v.sucher && <small>sucht</small>}
                {(v.gefunden || []).includes(id) && <small>gefunden</small>}
                {id === ich && <small>du</small>}
              </li>
            ))}
          </ul>
        )}
        <div className="pk-vs-knoepfe">{knoepfe}</div>
        <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
          <span>Zu</span>
        </button>
      </div>
    </div>
  );
}
