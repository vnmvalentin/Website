// ui/DjAbstimmung.jsx — über den DJ abstimmen (seit Runde 47, 28.11.2026 — Nutzer: „Voteskippen oder Votekicken bei
// DJs“): „Lied überspringen“ und „DJ abwählen“, je mit Stand der Stimmen. Steht im Tablet am Pult (Gäste) und im Menü
// unter „Leute“ — so stimmt man auch von der Tanzfläche aus ab. Die Regeln (wie viele Stimmen, Sperre nach dem Abwählen)
// stehen im Server (Backend/partykeller/party.js „abstimmen“); welche Stimme man selbst abgegeben hat, merkt sich die
// Seite (Keller.jsx meineStimmen), der Server sagt nur, wie viele es sind.
import React from "react";
import { SkipForward, UserMinus } from "lucide-react";

/**
 * @param {{ party: object, ich: number|null, djAdmin?: boolean, meine: { skip: number|null, kick: number|null },
 *   onAbstimmen: (was: "skip" | "kick") => void, knapp?: boolean }} props
 *   meine: für welches Lied (Nummer) bzw. welchen DJ (ID) man selbst gestimmt hat; knapp: ohne Erklärung (im Menü)
 */
export default function DjAbstimmung({ party, ich, djAdmin = false, meine, onAbstimmen, knapp = false }) {
  if (!party || party.dj === null || party.dj === undefined || party.dj === ich) return null;
  const st = party.stimmen || { skip: 0, kick: 0, skipNoetig: 2, kickNoetig: 2 };
  const skipAn = !!party.video && meine.skip === party.video.nr;
  const kickAn = meine.kick === party.dj;
  const name = party.djName || "den DJ";
  return (
    <section className="pk-t-abstimmung" aria-label={`Abstimmen über ${name}`}>
      <span className="pk-t-label">Abstimmen</span>
      <div className="pk-t-abst-knoepfe">
        <button type="button" className={`pk-t-btn${skipAn ? " an" : ""}`} aria-pressed={skipAn} disabled={!party.video} onClick={() => onAbstimmen("skip")} title={party.video ? "Noch einmal klicken nimmt deine Stimme zurück" : "Gerade läuft kein Lied"}>
          <SkipForward size={15} />
          <span>Lied überspringen</span>
          <em>{party.video ? `${st.skip}/${st.skipNoetig}` : "–"}</em>
        </button>
        {!djAdmin && (
          <button type="button" className={`pk-t-btn${kickAn ? " an" : ""}`} aria-pressed={kickAn} onClick={() => onAbstimmen("kick")} title="Noch einmal klicken nimmt deine Stimme zurück">
            <UserMinus size={15} />
            <span>{name} abwählen</span>
            <em>{`${st.kick}/${st.kickNoetig}`}</em>
          </button>
        )}
      </div>
      {!knapp && <small>Ab der Hälfte der Gäste läuft das nächste Lied, ab 60 % gibt {name} das Pult ab — je mit mindestens zwei Stimmen. Wer abgewählt wurde, legt fünf Minuten nicht auf.</small>}
    </section>
  );
}
