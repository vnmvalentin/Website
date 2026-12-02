// ui/VipAbzeichen.jsx — das VIP-Abzeichen am Namensschild, im Menü „Leute“ und im Reiter „VIP“ (Runde 60, 01.12.2026):
// je Stufe EIN gemaltes Bild (SVG), das mit den Monaten „krasser“ wird — wie die Sub-Abzeichen bei Twitch.
// Stufen und Farben: ../treue.js ABZEICHEN. Die Stufen unterscheiden sich an Umriss UND Farbe (Raute in Bronze, Silber,
// Gold → Stern → Raute mit Flügeln → Krone mit immer mehr Zacken und Steinen), damit man sie auch klein erkennt.
import React from "react";
import { ABZEICHEN, STUFEN, sauberStufe } from "../treue.js";
import "./treue.css";

const punkte = (liste) => liste.map(([x, y]) => `${x},${y}`).join(" ");
const RAUTE = [[12, 2.2], [20.6, 12], [12, 21.8], [3.4, 12]];
const stern = (mx, my, aussen, innen) => Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? innen : aussen;
  const w = -Math.PI / 2 + (i * Math.PI) / 5;
  return [+(mx + Math.cos(w) * r).toFixed(2), +(my + Math.sin(w) * r).toFixed(2)];
});
/** Krone: unten ein Band, darüber n Zacken (die mittlere am höchsten) */
function krone(n, x0 = 3.6, x1 = 20.4) {
  const aus = [[x0, 19.6], [x0, 9.2]];
  const breit = (x1 - x0) / (n - 1);
  for (let i = 1; i < n; i += 1) {
    const xi = x0 + i * breit;
    aus.push([+(xi - breit / 2).toFixed(2), 14.2]);
    // die Spitzen: außen 9,2 — zur Mitte hin höher
    const mitte = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
    aus.push([+xi.toFixed(2), i === n - 1 ? 9.2 : +(9.2 - mitte * 5.4).toFixed(2)]);
  }
  aus.push([x1, 19.6]);
  return aus;
}
/** Flügel links (rechts gespiegelt): drei Federn, die vom Körper weg nach oben zeigen */
const FLUEGEL = "M7.4 13.6 C5.2 13.4 2.2 11.8 0.8 8.2 C2.6 9.6 4 9.9 5.2 9.8 C3.9 8.9 3 7.4 2.8 5.6 C4.4 7.4 6.2 8.4 8 8.8 Z";

/**
 * @param {{ stufe: number, gross?: number, titel?: string, blass?: boolean }} props
 *   stufe 1 … 8 (0 zeigt nichts); gross: Kantenlänge in px; blass: noch nicht erreicht (Stufenleiter im Reiter „VIP“)
 */
export default function VipAbzeichen({ stufe, gross = 16, titel, blass = false }) {
  const s = sauberStufe(stufe);
  if (!s) return null;
  const a = ABZEICHEN[s - 1];
  const text = titel ?? `VIP · ${a.name} (ab ${STUFEN[s - 1]} ${STUFEN[s - 1] === 1 ? "Monat" : "Monaten"})`;
  const strich = { stroke: a.rand, strokeWidth: 1.5, strokeLinejoin: "round" };
  return (
    <svg className={`pk-abz${blass ? " pk-abz-blass" : ""}`} viewBox="0 0 24 24" width={gross} height={gross} role="img" aria-label={text}>
      <title>{text}</title>
      {(a.form === "fluegel" || a.fluegel) && (
        <g fill={a.form === "fluegel" ? a.licht : "#9fe8ff"} stroke={a.rand} strokeWidth="1" strokeLinejoin="round">
          <path d={FLUEGEL} transform={a.form === "krone" ? "translate(-0.6 3.2)" : undefined} />
          <path d={FLUEGEL} transform={a.form === "krone" ? "translate(24.6 3.2) scale(-1 1)" : "translate(24 0) scale(-1 1)"} />
        </g>
      )}
      {(a.form === "raute" || a.form === "fluegel") && (
        <>
          <polygon points={punkte(a.form === "fluegel" ? [[12, 3.4], [17.4, 12], [12, 20.6], [6.6, 12]] : RAUTE)} fill={a.grund} {...strich} />
          {/* Glanz: die linke obere Facette heller (eine Fläche, kein Verlauf) */}
          <polygon points={punkte(a.form === "fluegel" ? [[12, 5.6], [12, 12], [8.4, 12]] : [[12, 4.8], [12, 12], [5.8, 12]])} fill={a.licht} opacity="0.75" />
        </>
      )}
      {a.form === "stern" && (
        <>
          <polygon points={punkte(stern(12, 12.6, 10.4, 4.5))} fill={a.grund} {...strich} />
          <polygon points={punkte(stern(12, 12.6, 4.4, 1.9))} fill={a.licht} />
        </>
      )}
      {a.form === "krone" && (
        <>
          <polygon points={punkte(krone(a.zacken, a.fluegel ? 6.2 : 3.6, a.fluegel ? 17.8 : 20.4))} fill={a.grund} {...strich} />
          <rect x={a.fluegel ? 6.2 : 3.6} y="17.2" width={a.fluegel ? 11.6 : 16.8} height="2.4" fill={a.licht} opacity="0.8" />
          {Array.from({ length: a.steine }, (_, i) => {
            // Steine gleichmäßig auf dem Band; bei einem einzelnen sitzt er groß in der Mitte
            const x0 = a.fluegel ? 6.2 : 3.6;
            const breit = a.fluegel ? 11.6 : 16.8;
            const x = a.steine === 1 ? 12 : x0 + ((i + 0.5) / a.steine) * breit;
            return <circle key={i} cx={+x.toFixed(2)} cy="15.4" r={a.steine === 1 ? 2.2 : a.steine === 3 ? 1.7 : 1.05} fill={a.stein} stroke={a.rand} strokeWidth="0.6" />;
          })}
        </>
      )}
    </svg>
  );
}
