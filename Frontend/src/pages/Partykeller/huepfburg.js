// huepfburg.js — die Hüpfburg im Hof (seit 27.11.2026, Vorschlag 10, vom Nutzer gewählt; bis Runde 46 im Spaßraum —
// Nutzer 28.11.2026: „Hof größer und Hüpfburg dahin“). Rein, ohne three.js;
// gezeichnet in scene/huepfburg3d.js.
//
// Wer auf dem Polster steht, hüpft von selbst. Seit Runde 71 (Nutzer 3.12.2026: „Hüpfburg noch verbessern, sodass sie
// wirklich bouncy ist“) federt es wie echt: Bei der Landung sinkt man ins Polster ein (je höher, desto tiefer), dann
// wirft es einen wieder hoch. Mit der Leertaste holt man Schwung und hüpft von Mal zu Mal höher (bis HUEPFEN.max);
// ohne Taste klingt es auf die Grundhöhe ab. Wer neben jemandem steht, der hart landet, wird mit hochgeworfen.
// Vorher war es ein gleichförmiger Bogen von 0,85 m ohne Einsinken, die Leertaste setzte einen Sprung obendrauf.
// Jeder Browser rechnet die Bahn selbst; die Höhe jedes Hüpfers über der Grundhöhe meldet der eigene Browser
// (pk:huepf, Backend keller.js huepf). Hinein geht es nur durch die Öffnung (zur Hoftür hin); die aufgeblasenen Wände
// halten einen drin.

/**
 * Lage (Innenmaße des Polsters, Boden des Hofs): im vorderen Teil des Hofs (Runde 46) zwischen Pool und Mauer zur
 * Fahrbahn, links vom Turm der Rutsche aus gesehen; die Öffnung liegt in der rechten Wand (zur Hoftür), eingang = ihre
 * Ausdehnung in z. wand = Dicke der Luftwände, polster = Höhe des Polsters, hoch = Höhe der Wände über dem Polster.
 * (Im Hof ist Platz: 6 × 4,4 m statt 4,8 × 3,85 m im Spaßraum.)
 */
export const HUEPFBURG = { x0: -42.2, x1: -36.2, z0: 14.6, z1: 19.0, eingang: { z0: 15.9, z1: 17.7 }, wand: 0.45, polster: 0.32, hoch: 1.3 };
/**
 * Federn (Runde 71). Höhen in m über dem Polster, Zeiten in s.
 *   g: Schwerkraft auf dem Polster — leichter als beim Sprung (20), man hängt oben länger in der Luft
 *   basis: so hoch hüpft man von selbst; max: höchstens (Backend keller.js HUEPFBURG.max gleich)
 *   schwungMal/schwungPlus: mit Schwung (Leertaste) ist der nächste Hüpfer h · mal + plus hoch
 *   abklingen: ohne Taste h · abklingen (nicht unter basis)
 *   tief/sinkS: so tief sinkt man ein und so lange dauert es — [nach der Grundhöhe, ab hoch]
 *   katapult: wer im Umkreis r jemanden aus mindestens „ab“ landen sieht, fliegt beim nächsten Mal bis zu „plus“ (je
 *   nach Abstand und Höhe, höchstens „max“) höher
 *   salto: ab dieser Höhe dreht sich die Figur im Flug einmal um sich selbst
 */
export const HUEPFEN = {
  g: 13,
  basis: 0.75,
  max: 4.5,
  schwungMal: 1.35,
  schwungPlus: 0.45,
  abklingen: 0.55,
  tief: [0.07, 0.2],
  sinkS: [0.14, 0.24],
  hoch: 3,
  katapult: { r: 1.8, ab: 1.8, plus: 0.9, max: 1.8 },
  salto: 2.6,
};

/** Steht (x, z) auf dem Polster? */
export const aufPolster = (x, z) => x > HUEPFBURG.x0 && x < HUEPFBURG.x1 && z > HUEPFBURG.z0 && z < HUEPFBURG.z1;

const klemm01 = (x) => Math.min(1, Math.max(0, x));

/** Einsinken nach der Landung aus Höhe h → { tief (m), dauer (s) } */
export function einsinken(h) {
  const E = HUEPFEN;
  const k = klemm01((h - E.basis) / (E.hoch - E.basis));
  return { tief: E.tief[0] + (E.tief[1] - E.tief[0]) * k, dauer: E.sinkS[0] + (E.sinkS[1] - E.sinkS[0]) * k };
}

/** Flugzeit eines Hüpfers bis h, der in Höhe y0 beginnt (s): hinauf bis h, dann hinunter bis 0. */
export function huepfFlug(h, y0 = 0) {
  const g = HUEPFEN.g;
  return Math.sqrt((2 * Math.max(0, h - y0)) / g) + Math.sqrt((2 * Math.max(0, h)) / g);
}

/**
 * Stand eines Hüpfers s = { ab, h, y0? } zur Zeit t (s, dieselbe Uhr wie ab).
 * boden: wo der Boden unter den Füßen liegt, relativ zur Oberfläche des Polsters (0 auf dem Polster; wer im Flug durch
 * die Öffnung hinaus ist, fällt weiter bis −HUEPFBURG.polster und sinkt nicht ein).
 * → { y: Füße über der Oberfläche (beim Einsinken negativ), quetsch: 0 … 1 (wie tief gerade eingesunken), luft: true im
 *    Flug, fertig: true, wenn der Hüpfer vorbei ist (dann beginnt der nächste), flug: 0 … 1 Anteil der Flugzeit }
 */
export function huepfStand(s, t, boden = 0) {
  const g = HUEPFEN.g;
  const y0 = Math.min(s.y0 || 0, s.h);
  const hoch = Math.sqrt((2 * Math.max(0, s.h - y0)) / g);
  const seit = Math.max(0, t - s.ab);
  const runter = Math.sqrt((2 * Math.max(0, s.h - Math.min(0, boden))) / g);
  if (seit < hoch) return { y: s.h - 0.5 * g * (hoch - seit) ** 2, quetsch: 0, luft: true, fertig: false, flug: seit / (hoch + runter) };
  if (seit < hoch + runter) return { y: s.h - 0.5 * g * (seit - hoch) ** 2, quetsch: 0, luft: true, fertig: false, flug: seit / (hoch + runter) };
  if (boden < 0) return { y: boden, quetsch: 0, luft: false, fertig: true, flug: 1 };
  const e = einsinken(s.h);
  const u = (seit - hoch - runter) / e.dauer;
  if (u < 1) {
    const k = Math.sin(Math.PI * u);
    return { y: -e.tief * k, quetsch: (k * e.tief) / HUEPFEN.tief[1], luft: false, fertig: false, flug: 1 };
  }
  return { y: 0, quetsch: 0, luft: false, fertig: true, flug: 1 };
}

/** Wie hoch wird der nächste Hüpfer nach einem aus h? schwung: Leertaste; extra: zusätzlich (Katapult). */
export function naechsteHoehe(h, schwung, extra = 0) {
  const E = HUEPFEN;
  const n = schwung ? h * E.schwungMal + E.schwungPlus : Math.max(E.basis, h * E.abklingen);
  return Math.min(E.max, Math.max(E.basis, n + Math.max(0, extra)));
}

/** Jemand landet aus Höhe h im Abstand d (m) → so viel höher fliegt man beim nächsten Mal (0 = gar nicht). */
export function katapult(h, d) {
  const K = HUEPFEN.katapult;
  if (!(h >= K.ab) || !(d < K.r)) return 0;
  return Math.min(K.max, K.plus * (h / K.ab) * (1 - d / K.r));
}

/** Höhe über dem Polster beim Hüpfen von selbst, wenn nichts weiter bekannt ist (time: Uhr in s, id: Nummer — jeder in
 * seinem Takt). Seit Runde 71 nur noch für den Anfang: dort beginnt der erste Hüpfer. */
export function huepfHoehe(time, id) {
  const dauer = huepfFlug(HUEPFEN.basis) + einsinken(HUEPFEN.basis).dauer;
  const p = (((time / dauer + (id || 0) * 0.37) % 1) + 1) % 1;
  return huepfStand({ ab: 0, h: HUEPFEN.basis }, p * dauer).y;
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
