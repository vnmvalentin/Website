// moebel.js — Sofas und Tische, auf die man springen kann (Nutzer 29.11.2026: „auf alle Tische und Sofas raufspringen
// können“). Dasselbe Muster wie beim Bett im roten Zimmer (ebenen.js BETT_OBEN): Hinauf kommt man nur im Sprung, oben
// steht man auf der Fläche, wer von der Kante läuft, fällt weich hinunter. Rein, ohne three.js.
//
// Jede Oberfläche: ebene, das Rechteck, in dem die MITTE einer Figur oben stehen kann (x0…z1 — etwas kleiner als das
// Möbel, damit die Füße auf dem Polster stehen), hoch = Höhe der Fläche über dem Boden der Ebene, art (sofa | tisch).
// Die Maße stammen aus dem, was gebaut wird: Sitzecken im Saal (scene/saal.js), VIP-Sofas und -Tische (scene/oben3d.js
// mit VIP_SOFAS/VIP_TISCHE), Sitzecken der Lobby und Bänke der Karaoke-Kabinen (scene/keller3d.js). Wer dort ein Möbel
// verschiebt, zieht es hier mit (Test __tests__/moebel.test.js prüft die Lage gegen die Hindernisse).
//
// Die Hindernisse, die zu diesen Möbeln gehören, tragen `sprung` = Höhe, ab der man darüber hinweg ist (bei einer
// Sitzgruppe die NIEDRIGSTE Fläche darin — sonst würfe sie hinaus, wer auf dem niedrigeren Sofa steht). Die Szene lässt
// sie durch, solange die Füße so hoch sind (scene/saalSzene.js kollision).
import { EBENE, KABINEN, LOBBY_ECKEN, OBEN, UG, VIP_SOFAS, VIP_TISCHE } from "./ebenen.js";

/** Die drei Sitzecken an der linken Saalwand (Mitte in z, scene/saal.js) */
export const SAAL_ECKEN = [-6.6, -0.4, 5.8];
/** Höhen der Polster und Platten (über dem Boden der Ebene) */
export const MOEBEL_HOCH = { saalSofa: 0.55, saalTisch: 0.51, vipSofa: 0.52, vipTisch: 0.495, lobbySofa: 0.42, lobbyTisch: 0.525, bank: 0.42 };

const H = MOEBEL_HOCH;
const liste = [];
// ── Saal: je Ecke ein Sofa an der Wand, eins über Eck, ein runder Tisch ──
for (const z of SAAL_ECKEN) {
  liste.push({ ebene: EBENE.saal, art: "sofa", x0: -19.5, x1: -18.95, z0: z - 1.4, z1: z + 1.4, hoch: H.saalSofa });
  liste.push({ ebene: EBENE.saal, art: "sofa", x0: -18.0, x1: -16.0, z0: z - 2.15, z1: z - 1.85, hoch: H.saalSofa });
  liste.push({ ebene: EBENE.saal, art: "tisch", x0: -17.3, x1: -16.5, z0: z - 0.4, z1: z + 0.4, hoch: H.saalTisch });
}
// ── VIP-Flächen (Ebene 2): Sitz eines Sofas = 0,73 m tief, seine Mitte 0,135 m vor der Mitte des Sofas ──
for (const s of VIP_SOFAS) {
  const quer = s.blick % 2 === 1; // steht längs z
  const vor = s.blick === 0 || s.blick === 1 ? 1 : -1;
  const u = (s.lang - 0.52) / 2 - 0.25; // entlang (ohne die Armlehnen)
  // von der Mitte des Sofas zur Sitzkante hin: 0,16 … 0,3 (der Sitz reicht von −0,23 bis 0,5; weiter hinten käme die
  // Mitte der Figur bei den Sofas an der Wand über den Rand der begehbaren Fläche)
  const v0 = 0.16;
  const v1 = 0.3;
  if (quer) {
    const a = s.x + v0 * vor;
    const b = s.x + v1 * vor;
    liste.push({ ebene: EBENE.empore, art: "sofa", x0: Math.min(a, b), x1: Math.max(a, b), z0: s.z - u, z1: s.z + u, hoch: H.vipSofa });
  } else {
    const a = s.z + v0 * vor;
    const b = s.z + v1 * vor;
    liste.push({ ebene: EBENE.empore, art: "sofa", x0: s.x - u, x1: s.x + u, z0: Math.min(a, b), z1: Math.max(a, b), hoch: H.vipSofa });
  }
}
for (const t of VIP_TISCHE) {
  const r = Math.max(0.12, t.r - 0.25);
  liste.push({ ebene: EBENE.empore, art: "tisch", x0: t.x - r, x1: t.x + r, z0: t.z - r, z1: t.z + r, hoch: H.vipTisch });
}
// ── Lobby im Untergeschoss: Sitz hinten an der Wand, zwei Seitenteile, runder Tisch ──
for (const cx of LOBBY_ECKEN) {
  // (hinten: die Mitte der Figur darf nicht über UG.z1 − 0,5 hinaus — dort endet die begehbare Fläche, auch am Server)
  liste.push({ ebene: EBENE.keller, art: "sofa", x0: cx - 1.35, x1: cx + 1.35, z0: UG.z1 - 0.6, z1: UG.z1 - 0.5, hoch: H.lobbySofa });
  for (const s of [-1, 1]) liste.push({ ebene: EBENE.keller, art: "sofa", x0: cx + s * 1.5 - 0.1, x1: cx + s * 1.5 + 0.1, z0: UG.z1 - 1.65, z1: UG.z1 - 0.95, hoch: H.lobbySofa });
  liste.push({ ebene: EBENE.keller, art: "tisch", x0: cx - 0.3, x1: cx + 0.3, z0: UG.z1 - 1.55, z1: UG.z1 - 0.95, hoch: H.lobbyTisch });
}
// ── Karaoke-Kabinen: je eine schmale Bank an beiden Seitenwänden (0,46 m tief, 4,4 m lang). Oben steht die Mitte der
// Figur 0,4–0,45 m vor der Wand — dafür reicht die begehbare Fläche dort seit dem 29.11.2026 0,1 m näher an die Wand
// (KABINE_BANK), am Boden hält ein schmaler Streifen davor die Figur weiterhin 0,5 m von der Wand weg ──
export const KABINE_BANK = { tief: 0.4, streifen: 0.1, lang: 4.4, vor: 0.6 };
for (const k of KABINEN) {
  const cz = (k.z0 + k.z1) / 2 + KABINE_BANK.vor;
  for (const s of [-1, 1]) {
    const wand = s < 0 ? k.x0 : k.x1;
    const a = wand - s * KABINE_BANK.tief; // (= Rand der begehbaren Fläche; der Streifen, der sie trägt, beginnt 1 cm davor)
    const b = wand - s * (KABINE_BANK.tief + 0.05);
    liste.push({ ebene: EBENE.keller, art: "sofa", x0: Math.min(a, b), x1: Math.max(a, b), z0: cz - KABINE_BANK.lang / 2 + 0.3, z1: cz + KABINE_BANK.lang / 2 - 0.3, hoch: H.bank });
  }
}
// Oben (Empore, Untergeschoss) auf die begehbare Fläche beschneiden, in der die Mitte des Möbels liegt: Ein Tisch an
// der Wand reicht sonst mit seiner Fläche über den Rand, und der Server schöbe die Figur dort wieder herunter.
function beschnitten(o) {
  if (o.ebene === EBENE.saal) return o;
  const fl = Array.isArray(OBEN[o.ebene]) ? OBEN[o.ebene] : [OBEN[o.ebene]];
  const mx = (o.x0 + o.x1) / 2;
  const mz = (o.z0 + o.z1) / 2;
  const f = fl.find((r) => mx >= r.x0 && mx <= r.x1 && mz >= r.z0 && mz <= r.z1);
  return f ? { ...o, x0: Math.max(o.x0, f.x0), x1: Math.min(o.x1, f.x1), z0: Math.max(o.z0, f.z0), z1: Math.min(o.z1, f.z1) } : o;
}
export const OBERFLAECHEN = Object.freeze(liste.map((o) => Object.freeze(beschnitten(o))));
// (mit einem Hauch Spiel: Die Bank beginnt genau am Rand der begehbaren Fläche, und 13,3 + 0,4 ist in JS 13,700000000000001)
const EPS = 1e-6;
const auf = (o, x, z) => x >= o.x0 - EPS && x <= o.x1 + EPS && z >= o.z0 - EPS && z <= o.z1 + EPS;

/** Höhe der Fläche, auf der (x, z) auf dieser Ebene steht — 0, wenn dort kein Möbel ist, auf dem man stehen kann. */
export function oberflaecheBei(ebene, x, z) {
  let h = 0;
  for (const o of OBERFLAECHEN) if (o.ebene === ebene && o.hoch > h && auf(o, x, z)) h = o.hoch;
  return h;
}

/** Die Fläche (Rechteck mit hoch), auf der (x, z) steht — die höchste, wenn sich zwei überlappen — oder null. */
export function oberflaecheVon(ebene, x, z) {
  let best = null;
  for (const o of OBERFLAECHEN) if (o.ebene === ebene && (!best || o.hoch > best.hoch) && auf(o, x, z)) best = o;
  return best;
}

/**
 * Landen: die nächste Oberfläche höchstens `weit` von (x, z), die nicht höher ist als die Füße (h + Spiel). → { x, z,
 * hoch } (der Punkt auf ihr) oder null. Wer im Sprung über einem Möbel herunterkommt, landet so oben statt daneben.
 */
export function landeAuf(ebene, x, z, h, weit = 0.5) {
  let best = null;
  for (const o of OBERFLAECHEN) {
    if (o.ebene !== ebene || o.hoch > h + 0.2) continue;
    const nx = Math.max(o.x0, Math.min(o.x1, x));
    const nz = Math.max(o.z0, Math.min(o.z1, z));
    const d = Math.hypot(nx - x, nz - z);
    if (d <= weit && (!best || d < best.d)) best = { x: nx, z: nz, hoch: o.hoch, d };
  }
  return best;
}

/** Darf man mit den Füßen auf Höhe h über ein Hindernis mit `sprung` hinweg? (ohne sprung: nie) */
export const ueberHindernis = (r, h) => typeof r.sprung === "number" && h >= r.sprung - 0.05;
