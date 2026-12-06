// raeume.js — in welchem Raum eine Stelle liegt (seit Runde 46, 28.11.2026 — Nutzer: „Man kann ganz viele Knöpfe durch
// Wände bedienen“). Das Fadenkreuz nimmt nur noch Ziele, die im eigenen Raum liegen; wer in einer Tür steht, gehört
// zu beiden Räumen. Rein, ohne three.js (Prüfung: __tests__/runde46.test.js).
import { HOF, NOTAUSGANG, SPASS, TUER_EINGANG, TUER_HOF, zoneBei } from "./aussen.js";
import { EBENE, VIP_RAEUME, vipTuerZ } from "./ebenen.js";
import { KLO } from "./klo.js";
import { FLUR_WAND, TUER_ANBAU, TUER_BILLARD, TUER_EIS, imAnbau, imBillardzimmer, inEisbar } from "./anbau.js";

/** So nah an einer Tür gehört man zu beiden Räumen (man sieht und greift durch die offene Tür). */
export const TUER_NAH = 1.6;

/**
 * Raum an der Stelle (x, z) auf der Ebene `ebene` (../ebenen.js EBENE): "saal", "klo", "strasse", "hof", "spass",
 * auf der Empore "empore" oder "vip-<id>" (die Zimmer im Anbau); andere Ebenen (Treppe, Dach, Untergeschoss) als
 * Ganzes "ebene<nr>" — dort gelten eigene Regeln (die Karaoke-Kabinen prüft das Fadenkreuz schon selbst).
 */
export function raumBei(x, z, ebene = EBENE.saal) {
  if (ebene === EBENE.empore) {
    if (x < VIP_RAEUME.x1 + 0.05) {
      // (hinter dem Anbau liegt seit Runde 59 die Halle des Casinos — sie gehört zum Foyer: ein Raum)
      if (x < VIP_RAEUME.x0 - 0.05) return "vip-casino";
      const r = VIP_RAEUME.raeume.find((q) => z >= q.z0 - 0.1 && z <= q.z1 + 0.1);
      return r ? `vip-${r.id}` : "anbau";
    }
    return "empore";
  }
  if (ebene !== EBENE.saal) return `ebene${ebene}`;
  // Festwiese hinter dem Club samt Gasse und Weg (Runde 60) — vor allem anderen: sie liegt außen um das Haus herum
  if (zoneBei(x, z) === "festwiese") return "festwiese";
  // links der Hauswand: Hof (seit Runde 46 bis vor an die Fahrbahn) und dahinter der Spaßraum
  if (x < TUER_HOF.x - 0.15) return z < HOF.z0 - 0.15 ? "spass" : "hof";
  if (z > TUER_EINGANG.z + 0.15) return "strasse";
  // Anbau rechts neben der Bar (Runde 59): Billardzimmer und Eisbar — vor dem WC prüfen (sie grenzen bei z 5,4 aneinander)
  // (Runde 60: Flur, von dem beide Räume mit eigener Tür abgehen)
  if (imAnbau(x, z)) return inEisbar(x, z) ? "eisbar" : imBillardzimmer(x, z) ? "billard" : "flur";
  if (x > KLO.x0 && z > KLO.z0 - 0.2 && z < KLO.z1 + 0.2) return "klo";
  return "saal";
}

/** Die Türen auf Höhe des Saals: Mitte und die beiden Räume, die sie verbindet. */
export const TUEREN = [
  { x: (TUER_EINGANG.x0 + TUER_EINGANG.x1) / 2, z: TUER_EINGANG.z, a: "saal", b: "strasse" },
  { x: TUER_HOF.x, z: (TUER_HOF.z0 + TUER_HOF.z1) / 2, a: "saal", b: "hof" },
  { x: 23.3, z: 17.7, a: "strasse", b: "festwiese" }, // (Runde 60: das Tor zur Festwiese am rechten Ende des Gehwegs)
  // (Runde 81: der Notausgang hinten rechts — Mitte zwischen Tür und Zaun, so gehört man an beiden zu Saal und Wiese)
  { x: (NOTAUSGANG.x0 + NOTAUSGANG.x1) / 2, z: NOTAUSGANG.z - 0.6, a: "saal", b: "festwiese" },
  { x: (SPASS.tuer.x0 + SPASS.tuer.x1) / 2, z: HOF.z0, a: "hof", b: "spass" },
  { x: KLO.x0, z: (KLO.tuer.z0 + KLO.tuer.z1) / 2, a: "saal", b: "klo" },
  { x: 20, z: (TUER_ANBAU.z0 + TUER_ANBAU.z1) / 2, a: "saal", b: "flur" },
  { x: FLUR_WAND, z: (TUER_BILLARD.z0 + TUER_BILLARD.z1) / 2, a: "flur", b: "billard" },
  { x: FLUR_WAND, z: (TUER_EIS.z0 + TUER_EIS.z1) / 2, a: "flur", b: "eisbar" },
];

/** Alle Räume, zu denen die Stelle gehört (in einer Tür beide). → Set */
export function raeumeBei(x, z, ebene = EBENE.saal) {
  const r = new Set([raumBei(x, z, ebene)]);
  if (ebene === EBENE.saal) {
    for (const t of TUEREN) {
      if (Math.hypot(x - t.x, z - t.z) < TUER_NAH) {
        r.add(t.a);
        r.add(t.b);
      }
    }
  }
  if (ebene === EBENE.empore) {
    // die Türen der VIP-Zimmer liegen in der linken Hauswand, von der linken Empore aus
    for (const q of VIP_RAEUME.raeume) {
      if (Math.hypot(x - VIP_RAEUME.x1, z - vipTuerZ(q)) < TUER_NAH) {
        r.add("empore");
        r.add(`vip-${q.id}`);
      }
    }
  }
  return r;
}

/**
 * Liegt das Ziel im selben Raum wie man selbst? ich: { x, z, ebene }; ziel: { x, z } (dieselbe Ebene) — oder null
 * (dann gibt es nichts zu prüfen).
 */
export function erreichbar(ich, ziel) {
  if (!ziel || !Number.isFinite(ziel.x) || !Number.isFinite(ziel.z)) return true;
  const mein = raeumeBei(ich.x, ich.z, ich.ebene);
  for (const r of raeumeBei(ziel.x, ziel.z, ich.ebene)) if (mein.has(r)) return true;
  return false;
}
