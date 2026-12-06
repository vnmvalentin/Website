// ui/BetreiberAbzeichen.jsx — das Abzeichen des Betreibers am Namensschild, im Menü „Leute“ und auf dem Tablet (Runde 74,
// 3.12.2026, Nutzer: „für mich als Betreiber ein wesentlich cooleres Abzeichen als nur ‚Betreiber‘, wie bei VIP, aber in
// so rot oder Schatten“). Beide Lesarten gebaut, der Betreiber wählt in der Umkleide (Reiter „Nur für dich als
// Betreiber“, Platz „abzeichen“ — ../teile.js betreiberArt): Rot (Standard) mit einem Glanz, der darüber wandert,
// Schatten: schwarz, mit ziehendem Rauch und rotem Schimmer um die Schrift.
// Das Zeichen: ein Wappen mit Krone — anders im Umriss als alle VIP-Stufen (Raute, Stern, Krone ohne Wappen), damit man
// es auch klein nicht mit ihnen verwechselt.
import React from "react";
import "./betreiber.css";
import { KRONE, SCHILD, STEIN } from "../betreiberWappen.js";

const FARBEN = {
  rot: { schild: "#e3172d", rand: "#2a0006", licht: "#ff6f7b", krone: "#ffe3e6", stein: "#2a0006" },
  schatten: { schild: "#111116", rand: "#7b808e", licht: "#2e3039", krone: "#d4d7df", stein: "#ff2d42" },
};
// (die Form steht seit Runde 75 in ../betreiberWappen.js — der Höllenfürst trägt dasselbe Zeichen auf der Brust)

/**
 * @param {{ art?: "rot" | "schatten", nurZeichen?: boolean, gross?: number }} props
 *   nurZeichen: nur das Wappen (Menü „Leute“, Tablet, Umkleide); sonst die Pille mit Wappen und „Betreiber“
 */
export default function BetreiberAbzeichen({ art = "rot", nurZeichen = false, gross = 15 }) {
  const a = art === "schatten" ? "schatten" : "rot";
  const f = FARBEN[a];
  const zeichen = (
    <svg className={`pk-chef-zeichen pk-chef-zeichen-${a}`} viewBox="0 0 24 24" width={gross} height={gross} role="img" aria-label="Owner">
      <title>Owner</title>
      <path d={SCHILD} fill={f.schild} stroke={f.rand} strokeWidth="1.5" strokeLinejoin="round" />
      {/* Glanz: die linke obere Hälfte heller (eine Fläche, kein Verlauf) */}
      <path d="M12 4.6 L5.7 7 V10.6 H12 Z" fill={f.licht} opacity="0.8" />
      <polygon points={KRONE} fill={f.krone} stroke={f.rand} strokeWidth="0.7" strokeLinejoin="round" />
      <circle cx={STEIN.x} cy={STEIN.y} r={STEIN.r} fill={f.stein} />
    </svg>
  );
  if (nurZeichen) return zeichen;
  return (
    <small className={`pk-chef pk-chef-${a}`}>
      {zeichen}
      <span>Owner</span>
    </small>
  );
}
