// feld.js — die Festwiese auf dem freien Feld hinter der Stadt (seit Runde 49, 28.11.2026; Nutzer: „bei der 2.
// Spirale und bei dem Trichter sollten mehr Sachen sein — man fährt ins Void“). Bis dahin stand dort nur die Schiene
// im Dunkeln: Die Stadt (scene/dach.js) reicht etwa 180 m weit, Schrauben-Serie (z −240) und Trichter liegen dahinter.
//
// Hier steht nur, WAS WO steht — rein, ohne three.js, damit __tests__/runde49.test.js nachrechnen kann, dass der Zug
// durch nichts davon fährt. Gebaut wird es in scene/feld3d.js:
//   - Leuchtringe um die Schrauben-Serie: der Zug rollt durch sie hindurch (Halbmesser 11,5 m — die Hülle des Zugs
//     reicht beim Rollen höchstens 8,6 m vom Drehpunkt; nicht dort, wo eine Stütze steht)
//   - Lichtmasten mit Suchscheinwerfern zu beiden Seiten der Schrauben
//   - am Trichter: Riesenrad, Festzelte; im Trichter eine Discokugel über der Mitte
//   - Heißluftballons hoch über dem Feld, Lichter auf der Wiese
import { STRECKE, TRICHTER, halleBei, stuetzen, zugKreuzt } from "./achterbahn.js";

/** Pseudozufall 0…1 (fest, damit alle dasselbe sehen) */
export const zufall = (n) => {
  const w = Math.sin(n * 91.345 + 2.7) * 43758.5453;
  return w - Math.floor(w);
};

/** Schrauben-Serie: Anfang und Ende (x), Höhe und z der Schiene (aus der Strecke: die Punkte mit Rolle außerhalb der Hallen) */
export const SCHRAUBE = (() => {
  const p = STRECKE.filter((k) => typeof k.rolle === "number" && !halleBei([k.x, k.y, k.z]));
  return { x0: Math.min(...p.map((k) => k.x)), x1: Math.max(...p.map((k) => k.x)), y: p[0].y, z: p[0].z };
})();
export const RING_R = 11.5;
export const RING_DICKE = 0.35;

/** Ein Ring als Vieleck (für die Prüfung): Punkte in der Ebene quer zur Schiene. */
export function ringPunkte(x, n = 24) {
  return Array.from({ length: n + 1 }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return [x, SCHRAUBE.y + RING_R * Math.sin(a), SCHRAUBE.z + RING_R * Math.cos(a)];
  });
}

let ringe = null;
/** x der Leuchtringe: alle 17 m, nicht an einer Stütze und nur, wo der Zug sie sicher nicht streift. */
export function feldRinge() {
  if (ringe) return ringe;
  const st = stuetzen().filter((s) => Math.abs(s.a[2] - SCHRAUBE.z) < 3);
  ringe = [];
  for (let x = SCHRAUBE.x0 + 8; x <= SCHRAUBE.x1 - 4; x += 17) {
    if (st.some((s) => Math.abs(s.a[0] - x) < 1.5)) continue;
    const p = ringPunkte(x);
    let frei = true;
    for (let k = 0; k < p.length - 1 && frei; k += 1) if (zugKreuzt(p[k], p[k + 1], RING_DICKE + 0.3)) frei = false;
    if (frei) ringe.push(x);
  }
  return ringe;
}

/** Lichtmasten: zu beiden Seiten der Schrauben (z ± 26), je 22 m hoch, oben ein Scheinwerfer. */
export const MASTEN = Array.from({ length: 8 }, (_, k) => ({ x: SCHRAUBE.x0 + 14 + k * 26, z: SCHRAUBE.z + (k % 2 ? 26 : -26), h: 22 }));

/**
 * Riesenrad (Achse längs z, dreht sich langsam). Seit Runde 60 steht es auf der Festwiese direkt hinter dem Club
 * (../festwiese.js — Nutzer: „damit das Riesenrad eine bessere Sicht bietet“); bis dahin östlich vom Trichter. Am
 * Trichter bleiben die Festzelte. (Backend/partykeller/festwiese.js RIESENRAD gleich halten.)
 */
export const RIESENRAD = { x: 43, z: -46, r: 20, mitte: 24, gondeln: 16 };
export const ZELTE = [
  { x: TRICHTER.x - 18, z: TRICHTER.z - 66, r: 7, h: 9, farbe: "#ff3f9e" },
  { x: TRICHTER.x + 8, z: TRICHTER.z - 72, r: 9, h: 11, farbe: "#19d3c5" },
  { x: TRICHTER.x + 34, z: TRICHTER.z - 62, r: 6, h: 8, farbe: "#ffcf3a" },
  { x: TRICHTER.x + 58, z: TRICHTER.z - 50, r: 7, h: 9, farbe: "#8f6bff" },
];
/** Discokugel im Trichter, über der Mitte (die unterste Windung liegt 19,5 m weiter außen) */
export const TRICHTER_KUGEL = { x: TRICHTER.x, y: 27, z: TRICHTER.z, r: 6 };

/** Heißluftballons hoch über dem Feld: Ort, Größe, Farbe, wie sie treiben */
export const BALLONS = Array.from({ length: 7 }, (_, k) => ({
  x: 40 + k * 52 + zufall(k) * 20,
  y: 50 + zufall(k * 3.3) * 26,
  z: -285 - zufall(k * 5.1) * 70,
  r: 6 + zufall(k * 7.7) * 3,
  farbe: ["#ff3f9e", "#19d3c5", "#ffcf3a", "#ff7a2f", "#8f6bff", "#5fe36b", "#ffffff"][k % 7],
  w: zufall(k * 9.9) * 6,
}));

/** Lichter auf der Wiese (wie viele Leute mit Leuchtstäben und Handys): Bereich und Zahl */
export const WIESE = { x0: 30, x1: 410, z0: -330, z1: -255, zahl: 900 };
/**
 * Der Boden der Wiese (seit Runde 59 — Nutzer: „momentan ist die Wiese aber noch schwarz“): Gras statt des dunklen
 * Stadtbodens, um die Kirmes heller. scene/dach.js spart diese Fläche im Stadtboden aus (keine zwei Flächen
 * aufeinander), scene/feld3d.js legt die Wiese hinein.
 */
export const WIESE_BODEN = { x0: 20, x1: 440, z0: -346, z1: -166 };
