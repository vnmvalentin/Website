// ui/VipTreue.jsx — im Reiter „VIP“: die eigene Stufe nach Monaten, was als Nächstes kommt, die Leiter aller Stufen
// und die Stücke, die es nur über die Monate gibt (Runde 60, 01.12.2026). Zahlen und Namen: ../treue.js, ../teile.js.
import React from "react";
import { Check, Lock } from "lucide-react";
import VipAbzeichen from "./VipAbzeichen.jsx";
import { TEILE } from "../teile.js";
import { ABZEICHEN, STUFEN, TEILE_TREUE, monateText, naechste, stufeVon } from "../treue.js";

const stueckName = (platz, nr) => TEILE[platz]?.[nr - 1] || "";
// alle Treue-Stücke nach Monat sortiert: [{ name, ab }]
const STUECKE = Object.entries(TEILE_TREUE)
  .flatMap(([platz, stuecke]) => Object.entries(stuecke).map(([nr, ab]) => ({ name: stueckName(platz, Number(nr)), ab })))
  .sort((a, b) => a.ab - b.ab);

/**
 * @param {{ monate: number, admin?: boolean }} props
 *   monate: Monate mit VIP-Pass, wie der Server sie zählt (0 = kein Pass); admin: Betreiber (trägt alles)
 */
export default function VipTreue({ monate = 0, admin = false }) {
  const stufe = stufeVon(monate);
  const weiter = naechste(monate, stueckName);
  return (
    <section className="pk-treue" aria-label="VIP-Stufen">
      <div className="pk-treue-kopf">
        <VipAbzeichen stufe={stufe || 1} gross={44} blass={!stufe} />
        <span>
          <b>{stufe ? `Stufe ${stufe} von ${STUFEN.length}: ${ABZEICHEN[stufe - 1].name}` : "Je länger du VIP bist, desto höher deine Stufe"}</b>
          <small>
            {stufe
              ? `Du bist ${monateText(monate)} VIP.${weiter ? ` Als Nächstes: ${weiter.name} ab Monat ${weiter.monate}${weiter.stueck ? ` — dazu: ${weiter.stueck}` : ""}.` : " Höher geht es nicht."}`
              : "Das Abzeichen an deinem Namen wechselt mit den Monaten. Sie zählen zusammen — eine Pause setzt nichts zurück."}
          </small>
        </span>
      </div>
      <ol className="pk-treue-leiter">
        {STUFEN.map((ab, i) => (
          <li key={ab} className={`${i < stufe ? "da" : ""}${i + 1 === stufe ? " jetzt" : ""}`}>
            <VipAbzeichen stufe={i + 1} gross={28} blass={i >= stufe} />
            <span>{ab === 1 ? "1 Monat" : `${ab} Monate`}</span>
          </li>
        ))}
      </ol>
      <ul className="pk-treue-stuecke">
        {STUECKE.map((s) => {
          const hat = admin || (stufe > 0 && monate >= s.ab);
          return (
            <li key={s.name} className={hat ? "" : "fehlt"}>
              <span className="pk-treue-name">{hat ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}<span>{s.name}</span></span>
              <span>{hat ? "in deiner Umkleide" : `ab Monat ${s.ab}`}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
