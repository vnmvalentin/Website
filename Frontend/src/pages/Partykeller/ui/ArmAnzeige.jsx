// ArmAnzeige.jsx — Armdrücken am Stehtisch: wer gegen wen, das Herunterzählen und wie weit die Hände drüben sind.
// Den Stand rechnet der Server (Backend/partykeller/armdruecken.js); hier wird er nur gezeigt.
import React, { useEffect, useState } from "react";
import { ARM_ZIEL } from "../zuzweit.js";

const FARBEN = ["#19d3c5", "#ff3f9e"]; // Seite 0, Seite 1 (wie am Airhockey-Tisch)

/**
 * @param {{ arm: { sp: (number|null)[], ph: string, st: number, los: number, sg: number|null }, namen: string[], versatz: number, touch: boolean }} props
 *   versatz: Serverzeit minus eigene Uhr (ms)
 */
export default function ArmAnzeige({ arm, namen, versatz, touch }) {
  const [, setTick] = useState(0);
  // solange heruntergezählt wird, zehnmal je Sekunde neu rechnen
  useEffect(() => {
    if (arm.ph !== "zaehlen") return undefined;
    const z = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(z);
  }, [arm.ph, arm.los]);
  const rest = arm.ph === "zaehlen" ? Math.ceil((arm.los - (Date.now() + versatz)) / 1000) : 0;
  // der Server schaltet erst mit dem ersten Druck auf „los“ — nach dem Herunterzählen gilt es hier schon
  const los = arm.ph === "los" || (arm.ph === "zaehlen" && rest <= 0);
  const anteil = Math.max(-1, Math.min(1, arm.st / ARM_ZIEL)); // > 0: Seite 0 drückt hinüber
  const text =
    arm.ph === "ende" ? `${namen[arm.sg] || "?"} gewinnt — ${namen[1 - arm.sg] || "?"} trinkt einen Kurzen · gleich Revanche`
    : arm.ph === "warten" ? "Warte auf einen Gegner — er tritt an die andere Seite des Tischs"
    : los ? (touch ? "Drücken! Abwechselnd links und rechts" : "Drücken! Linke und rechte Maustaste im Wechsel")
    : "Gleich geht es los";
  return (
    <div className="sa-panel pk-arm" role="status">
      <div className="pk-arm-kopf">
        <b style={{ color: FARBEN[0] }}>{namen[0] || "?"}</b>
        {arm.ph === "zaehlen" && rest > 0 ? <strong>{rest}</strong> : <span>gegen</span>}
        <b style={{ color: FARBEN[1] }}>{namen[1] || "?"}</b>
      </div>
      <div className="pk-arm-bahn" aria-hidden="true">
        {/* der Punkt wandert zu dem, der gerade vorn liegt */}
        <i style={{ left: `${50 - anteil * 50}%`, background: anteil >= 0 ? FARBEN[0] : FARBEN[1] }} />
      </div>
      <small>{text}</small>
    </div>
  );
}
