// huepfburg.js — die Hüpfburg im Hof (seit 27.11.2026, Vorschlag 10, vom Nutzer gewählt; bis Runde 46 im Spaßraum —
// Nutzer 28.11.2026: „Hof größer und Hüpfburg dahin“). Rein, ohne three.js;
// gezeichnet in scene/huepfburg3d.js.
//
// Wer auf dem Polster steht, hüpft von selbst (in der Szene, bei allen gleich gerechnet aus Zeit und Nummer der Person —
// der Server muss davon nichts wissen); die Leertaste springt dort fast doppelt so hoch. Hinein geht es nur durch die
// Öffnung (zur Hoftür hin); die aufgeblasenen Wände halten einen drin.

/**
 * Lage (Innenmaße des Polsters, Boden des Hofs): im vorderen Teil des Hofs (Runde 46) zwischen Pool und Mauer zur
 * Fahrbahn, links vom Turm der Rutsche aus gesehen; die Öffnung liegt in der rechten Wand (zur Hoftür), eingang = ihre
 * Ausdehnung in z. wand = Dicke der Luftwände, polster = Höhe des Polsters, hoch = Höhe der Wände über dem Polster.
 * (Im Hof ist Platz: 6 × 4,4 m statt 4,8 × 3,85 m im Spaßraum.)
 */
export const HUEPFBURG = { x0: -42.2, x1: -36.2, z0: 14.6, z1: 19.0, eingang: { z0: 15.9, z1: 17.7 }, wand: 0.45, polster: 0.32, hoch: 1.3 };
/** Hüpfen von selbst: so hoch (m) und so lange dauert ein Hüpfer (s). Sprung mit der Leertaste: mal so hoch. */
export const HUEPFEN = { hoch: 0.85, dauer: 0.82, sprungMal: 1.8 };

/** Steht (x, z) auf dem Polster? */
export const aufPolster = (x, z) => x > HUEPFBURG.x0 && x < HUEPFBURG.x1 && z > HUEPFBURG.z0 && z < HUEPFBURG.z1;

/** Höhe über dem Polster beim Hüpfen von selbst (time: Uhr in s, id: Nummer der Person — jeder hüpft im eigenen Takt). */
export function huepfHoehe(time, id) {
  const p = (time / HUEPFEN.dauer + (id || 0) * 0.37) % 1;
  return 4 * HUEPFEN.hoch * p * (1 - p);
}

/**
 * Die Luftwände als Rechtecke (Hindernisse beim Laufen, ohne Blob-Radius): links, hinten, vorn ganz, rechts in zwei
 * Stücken um die Öffnung.
 */
export function huepfWaende() {
  const H = HUEPFBURG;
  const w = H.wand;
  return [
    { x0: H.x0 - w, x1: H.x0, z0: H.z0 - w, z1: H.z1 + w },
    { x0: H.x0 - w, x1: H.x1 + w, z0: H.z0 - w, z1: H.z0 },
    { x0: H.x0 - w, x1: H.x1 + w, z0: H.z1, z1: H.z1 + w },
    { x0: H.x1, x1: H.x1 + w, z0: H.z0 - w, z1: H.eingang.z0 },
    { x0: H.x1, x1: H.x1 + w, z0: H.eingang.z1, z1: H.z1 + w },
  ];
}
