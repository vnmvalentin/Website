// rutsche.js — die lange Rutsche vom Dach in den Pool (Runde 37, Nutzer: „Rutsche vom Dach in den Pool, die schön
// lang ist“). Start hinter der Dachterrasse (an ihrer Rückseite zur Luke hin — links stehen Bildschirm und Bar), quer
// über das Dach nach links, über die Dachkante, über den Hof hinaus und in 1¾ Windungen um einen Turm im Pool hinab,
// dann ins Wasser. Rein, ohne three.js.
//
// Der Server merkt sich nur, wann jemand losrutscht (Backend/partykeller/keller.js `rutsche`, RUTSCHE.ms dort gleich
// halten — prüft __tests__/rutsche.test.js), und setzt ihn danach in den Pool. Die Bahn rechnet jeder Browser selbst.
//
// Die Strecke ist der Weg der Sitzfläche (Boden der Rinne). Tempo wie auf einer echten Rutsche: √(v0² + 2·g·k·Δh)
// mit Reibung (k < 1), daher wird es unten schneller.

/** Wo man auf der Dachterrasse steht, um loszurutschen (E), und so nah muss man sein; wo man im Pool landet. */
export const RUTSCHE = { start: { x: -7.2, z: 5.85 }, nah: 2.4, landung: { x: -37.1, z: 6.3 } };
/** Plattform am Start (hinter dem Geländer der Terrasse, vier Stufen hoch) und der Turm im Pool, um den sie sich windet. */
export const RUTSCHE_TURM = { x: -40, z: 8.4, r: 2.9, oben: 7.3, unten: 1.6, windungen: 1.75 }; // (ganz über dem Becken)
const G = 9.81;
const REIBUNG = 0.3; // so viel der Fallhöhe wird zu Tempo (der Rest geht in Reibung)
const V0 = 3.4; // Anschwung am Start (man stößt sich ab)
const DS = 0.25;

// Stützpunkte: Dach, Kante, über den Hof, dann die Windungen (Winkel nimmt ab: von −90° um den Turm), Auslauf ins Wasser
const T = RUTSCHE_TURM;
const wendel = [];
const SCHRITT = 30;
const GESAMT = T.windungen * 360;
for (let w = 0; w <= GESAMT; w += SCHRITT) {
  const winkel = ((-90 - w) * Math.PI) / 180;
  wendel.push([T.x + T.r * Math.cos(winkel), T.oben - ((T.oben - T.unten) * w) / GESAMT, T.z + T.r * Math.sin(winkel)]);
}
export const RUTSCHE_PUNKTE = [
  [-7.2, 11.7, 4.75], // Start oben auf dem Turm (1,9 m über dem Deck)
  [-13, 11.05, 4.75],
  [-20, 10.55, 4.8], // über der Dachkante (Brüstung bis 10,25)
  [-24.5, 9.95, 4.9],
  [-29, 8.95, 5.0],
  [-34, 7.9, 5.1],
  ...wendel.slice(0, 1).map(([x, , z]) => [x + 2, 7.55, z]), // auf den Turm zu
  ...wendel,
  [T.x + T.r, 1.1, T.z - 1.3], // Auslauf nach vorn (−z)
  [T.x + T.r, 0.75, RUTSCHE.landung.z + 0.2],
];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Catmull-Rom (gleichförmig) durch die Stützpunkte, Abschnitt i, u ∈ [0, 1]. */
function kurve(p, i, u) {
  const p0 = p[Math.max(0, i - 1)];
  const p1 = p[i];
  const p2 = p[i + 1];
  const p3 = p[Math.min(p.length - 1, i + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  return [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3));
}

let gebaut = null;
/**
 * Die Rutsche alle DS Meter: { n, pos[i], vorn[i], neigung[i] (Schräglage zur Kurveninnenseite, rad), t[i], dauer, lang }.
 */
export function rutscheBahn() {
  if (gebaut) return gebaut;
  const p = RUTSCHE_PUNKTE;
  const fein = [];
  for (let i = 0; i < p.length - 1; i += 1) {
    const schritte = Math.max(6, Math.ceil(len(sub(p[i + 1], p[i])) * 8));
    for (let k = 0; k < schritte; k += 1) fein.push(kurve(p, i, k / schritte));
  }
  fein.push(p[p.length - 1]);
  const bogen = [0];
  for (let i = 1; i < fein.length; i += 1) bogen.push(bogen[i - 1] + len(sub(fein[i], fein[i - 1])));
  const lang = bogen[bogen.length - 1];
  const n = Math.floor(lang / DS) + 1;
  const pos = [];
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    const s = Math.min(lang, i * DS);
    while (j < bogen.length - 2 && bogen[j + 1] < s) j += 1;
    const f = (s - bogen[j]) / (bogen[j + 1] - bogen[j] || 1);
    pos.push(fein[j].map((v, k) => v + (fein[j + 1][k] - v) * f));
  }
  const vorn = pos.map((_, i) => norm(sub(pos[Math.min(n - 1, i + 1)], pos[Math.max(0, i - 1)])));
  const y0 = pos[0][1];
  const v = pos.map((q) => Math.sqrt(V0 * V0 + 2 * G * REIBUNG * Math.max(0, y0 - q[1])));
  // Schräglage: Richtungsänderung waagerecht × Tempo² (wie in einer Steilkurve), höchstens 35°
  const neigung = pos.map((_, i) => {
    if (i < 1 || i > n - 2) return 0;
    const a = vorn[i - 1];
    const b = vorn[i + 1];
    const quer = a[0] * b[2] - a[2] * b[0]; // Vorzeichen: Linkskurve / Rechtskurve
    const k = Math.asin(Math.max(-1, Math.min(1, quer))) / (2 * DS);
    return Math.max(-0.6, Math.min(0.6, Math.atan((v[i] * v[i] * k) / G)));
  });
  const t = [0];
  for (let i = 1; i < n; i += 1) t.push(t[i - 1] + DS / ((v[i - 1] + v[i]) / 2));
  gebaut = { n, pos, vorn, neigung, v, t, dauer: t[n - 1], lang };
  return gebaut;
}

/** So lange dauert eine Fahrt (Sekunden) — der Server setzt einen danach in den Pool (RUTSCHE.ms). */
export const rutscheDauer = () => rutscheBahn().dauer;

/**
 * Wo man `sek` Sekunden nach dem Losrutschen ist. → { pos: [x, y, z] (Sitzfläche), vorn, neigung, v, s } oder null
 * (vorher / danach).
 */
export function rutscheStand(sek) {
  const b = rutscheBahn();
  if (!Number.isFinite(sek) || sek < 0 || sek > b.dauer) return null;
  let lo = 0;
  let hi = b.n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (b.t[m] <= sek) lo = m;
    else hi = m;
  }
  const f = (sek - b.t[lo]) / (b.t[hi] - b.t[lo] || 1);
  const mix = (a, c) => a.map((x, k) => x + (c[k] - x) * f);
  return { pos: mix(b.pos[lo], b.pos[hi]), vorn: norm(mix(b.vorn[lo], b.vorn[hi])), neigung: b.neigung[lo] + (b.neigung[hi] - b.neigung[lo]) * f, v: b.v[lo], s: (lo + f) * DS };
}
