// scene/gebaeude.js — der Grundriss des Spieleabend-Hauses: in der Mitte der Flur, rundherum die Räume.
//
// Jeder Ort (Flur und je Spiel ein Raum) ist ein Quadrat von 16 × 16 und wird von raum.js um seinen eigenen
// Mittelpunkt gebaut. Hier steht nur, wo er im Haus liegt (x, z), wie er gedreht ist (r) und wo seine Öffnungen sind.
// Die Räume grenzen direkt an die vier Wände des Flurs; ihre Vorderwand (in Raumkoordinaten +z) zeigt zum Flur und
// hat dort die Öffnung, das Fenster in der Rückwand zeigt nach draußen:
//
//                 ┌────────┬────────┐
//                 │ Raum 1 │ Raum 2 │
//        ┌────────┼────────┴────────┼────────┐
//        │ Raum 3 │      Flur       │ Raum 4 │
//        └────────┼────────┬────────┼────────┘
//                 │ Raum 5 │ Raum 6 │
//                 └────────┴────────┘
//
// Die Szene (zimmerSzene.js) stellt das Haus immer so hin, dass der Ort, in dem man steht, im Ursprung liegt — alles,
// was im Raum passiert (Tisch, Stühle, Laufen, Kamera), rechnet deshalb weiter in Raumkoordinaten. `umrechnen` bringt
// einen Punkt samt Blickrichtung von einem Ort in den nächsten, wenn man durch eine Öffnung geht.
//
// Wände: 0 = hinten (−z), 1 = links (−x), 2 = vorn (+z), 3 = rechts (+x). Ein siebter Raum bräuchte einen weiteren
// Platz (etwa über einen zweiten Flur).
import { SPIELE } from "../spiele.js";

// Plätze der Räume: Mitte im Haus, Drehung, die Öffnung im Flur (Wand, Lage) und dieselbe Öffnung in der Vorderwand
// des Raums (ox, in Raumkoordinaten)
const PLAETZE = [
  { x: -8, z: -16, r: 0, wand: 0, pos: -4, ox: 4 },
  { x: 8, z: -16, r: 0, wand: 0, pos: 4, ox: -4 },
  { x: -16, z: 0, r: Math.PI / 2, wand: 1, pos: 0, ox: 0 },
  { x: 16, z: 0, r: -Math.PI / 2, wand: 3, pos: 0, ox: 0 },
  { x: -8, z: 16, r: Math.PI, wand: 2, pos: -4, ox: -4 },
  { x: 8, z: 16, r: Math.PI, wand: 2, pos: 4, ox: 4 },
];

const raeume = Object.keys(SPIELE).filter((id) => !SPIELE[id].flur);

/** id → { x, z, r, oeffnungen: [{ wand, pos, ziel, raum, spiel }] } */
export const ORTE = {
  flur: {
    x: 0,
    z: 0,
    r: 0,
    oeffnungen: raeume.slice(0, PLAETZE.length).map((id, i) => ({ wand: PLAETZE[i].wand, pos: PLAETZE[i].pos, ziel: id, raum: SPIELE[id].raum, spiel: SPIELE[id].name })),
  },
};
raeume.slice(0, PLAETZE.length).forEach((id, i) => {
  const p = PLAETZE[i];
  ORTE[id] = { x: p.x, z: p.z, r: p.r, oeffnungen: [{ wand: 2, pos: p.ox, ziel: "flur", raum: "Flur", spiel: "" }] };
});

/** Punkt { x, z } samt Blickrichtung r aus den Koordinaten des Orts `von` in die des Orts `nach` umrechnen. */
export function umrechnen(von, nach, p) {
  // ins Haus …
  const c = Math.cos(von.r);
  const s = Math.sin(von.r);
  const hx = von.x + p.x * c + p.z * s;
  const hz = von.z - p.x * s + p.z * c;
  // … und in den anderen Ort
  const dx = hx - nach.x;
  const dz = hz - nach.z;
  const c2 = Math.cos(-nach.r);
  const s2 = Math.sin(-nach.r);
  return { x: dx * c2 + dz * s2, z: -dx * s2 + dz * c2, r: (p.r || 0) + von.r - nach.r };
}
