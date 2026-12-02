// spassSpiele.js — Darts, Greifautomat und Kicker im Spaßraum (Runde 38). Rein, ohne three.js und React.
//
// Die Regeln rechnet der Server (Backend/partykeller/darts.js, greifer.js, kicker.js; Orte in keller.js DARTS,
// GREIFER, KICKER). Hier stehen die Maße, die Browser und Server gleich kennen müssen (prüft
// __tests__/spassSpiele.test.js gegen die Zahlen des Servers), und die Zeitleiste des Greifers, die jeder Browser aus
// dem Augenblick des Fallens selbst abspielt.

import { SPASS } from "./aussen.js";

// ── Darts ──
/** Die zwei Scheiben an der linken Wand (Mitte; die Scheibe schaut nach +x) und die Stehplätze an der Wurflinie. */
export const DARTS = [
  { x: SPASS.x0 + 0.06, z: -9.6, steh: { x: -34.2, z: -9.6 } },
  { x: SPASS.x0 + 0.06, z: -5.6, steh: { x: -34.2, z: -5.6 } },
];
/** Höhe der Scheibenmitte über dem Hallenboden, Abstand der Wurflinie von der Wand. */
export const DARTS_HOCH = 2.2;
export const DARTS_LINIE = 3.4;
export const DARTS_NAH = 1.3;
/** Maße der Scheibe (Halbmesser in Metern; Backend darts.js SCHEIBE gleich halten). */
export const DARTS_SCHEIBE = { r: 0.42, doppel: [0.3024, 0.3276], dreifach: [0.1848, 0.21], bull: 0.0336, auge: 0.0168 };
/** Felder im Uhrzeigersinn, oben beginnend. */
export const ZAHLEN = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
/** Steht man an der Wurflinie einer Scheibe? → Nummer oder −1 */
export function dartsLinieBei(x, z) {
  return DARTS.findIndex((d) => Math.hypot(x - d.steh.x, z - d.steh.z) <= DARTS_NAH);
}
/**
 * So wackelt das Ziel beim Zielen (Meter auf der Scheibe), je betrunkener, desto mehr: zwei langsame Wellen und ein
 * leichtes Zittern. Nur im eigenen Browser — geschickt wird, wohin das Ziel im Augenblick des Wurfs zeigt.
 */
export function dartsWackeln(zeit, rausch) {
  const a = 0.006 + 0.014 * Math.max(0, Math.min(6, rausch || 0));
  return {
    u: a * (Math.sin(zeit * 1.3) * 0.7 + Math.sin(zeit * 3.1 + 1) * 0.3) + 0.0015 * Math.sin(zeit * 17),
    v: a * (Math.cos(zeit * 1.1 + 0.5) * 0.7 + Math.sin(zeit * 2.7) * 0.3) + 0.0015 * Math.cos(zeit * 19),
  };
}

// ── Greifautomat ──
/** Der Automat steht hinten links in der Ecke (Mitte des Gehäuses), man steht davor und schaut nach −z. */
export const GREIFER = { x: -36.95, z: -12.7, steh: { x: -36.95, z: -11.25 }, nah: 2.2, breit: 1.3, tief: 1.2 };
/** Fahrbereich, Klappe und Plätze der Tiere im Automaten (Backend greifer.js FELD, KLAPPE, ORTE gleich halten). */
export const GREIFER_FELD = { x0: -0.5, x1: 0.5, z0: -0.45, z1: 0.45 };
export const GREIFER_KLAPPE = { x: 0.38, z: 0.33 };
export const PLUESCH_ORTE = [];
for (let i = 0; i < 3; i += 1) for (let k = 0; k < 3; k += 1) PLUESCH_ORTE.push({ x: -0.38 + k * 0.27 + (i % 2) * 0.06, z: -0.32 + i * 0.25 });
/** Zeitleiste ab dem Fallen in ms (Backend greifer.js ABLAUF gleich halten) und wie lange man fahren darf. */
export const GREIF_ABLAUF = { runter: 1400, zu: 2000, hoch: 3400, rutscht: 2900, fahrt: 5000, auf: 5500, ende: 6200 };
export const GREIF_ZEIT_MS = 25000;
/** Höhen im Automaten (über dem Boden des Fachs): oben fährt der Greifer, unten liegen die Tiere. */
export const GREIF_HOCH = { oben: 0.82, tief: 0.2 };

const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
/**
 * Wo der Greifer `ms` nach dem Fallen ist: { x, z, y (Höhe über dem Fach), zu (0 offen … 1 geschlossen), tier (Höhe
 * des gefangenen Tiers über dem Fach oder null — es hängt am Greifer), fallend (Höhe eines herausgerutschten Tiers oder
 * null) }. faellt: { x, z, fang, rutscht } vom Server.
 */
export function greiferLage(faellt, ms) {
  const A = GREIF_ABLAUF;
  const H = GREIF_HOCH;
  let x = faellt.x;
  let z = faellt.z;
  let y = H.oben;
  let zu = 0;
  if (ms < A.runter) y = H.oben - (H.oben - H.tief) * weich(ms / A.runter);
  else if (ms < A.zu) {
    y = H.tief;
    zu = weich((ms - A.runter) / (A.zu - A.runter));
  } else if (ms < A.hoch) {
    y = H.tief + (H.oben - H.tief) * weich((ms - A.zu) / (A.hoch - A.zu));
    zu = 1;
  } else if (ms < A.fahrt) {
    const f = weich((ms - A.hoch) / (A.fahrt - A.hoch));
    x = faellt.x + (GREIFER_KLAPPE.x - faellt.x) * f;
    z = faellt.z + (GREIFER_KLAPPE.z - faellt.z) * f;
    zu = 1;
  } else {
    x = GREIFER_KLAPPE.x;
    z = GREIFER_KLAPPE.z;
    zu = 1 - weich((ms - A.fahrt) / (A.auf - A.fahrt));
  }
  // ein gefangenes Tier hängt ab dem Zugreifen im Greifer, bis er über der Klappe aufgeht; dann fällt es hinein
  const haengt = (faellt.fang && ms >= A.zu - 150 && ms < A.auf) || (faellt.rutscht && ms >= A.zu - 150 && ms < A.rutscht);
  let tier = haengt ? y - 0.13 : null;
  let fallend = null;
  if (faellt.fang && ms >= A.auf) fallend = { x, z, y: Math.max(-0.5, H.oben - 0.13 - 4.9 * ((ms - A.auf) / 1000) ** 2), klappe: true };
  if (faellt.rutscht && ms >= A.rutscht) {
    const yR = H.tief + (H.oben - H.tief) * weich((A.rutscht - A.zu) / (A.hoch - A.zu)) - 0.13;
    fallend = { x: faellt.x, z: faellt.z, y: Math.max(H.tief - 0.08, yR - 4.9 * ((ms - A.rutscht) / 1000) ** 2), klappe: false };
  }
  if (ms >= A.ende) tier = null;
  return { x, z, y, zu, tier, fallend };
}

// ── Kicker ──
/**
 * Tischmitte im Spaßraum; gespielt wird wie an einem echten Tisch von den Längsseiten: Seite 0 steht bei −z (verteidigt
 * das Tor bei −x), Seite 1 bei +z; Stehplatz steh Meter von der Mitte. hoch: Höhe der Spielfläche über dem Boden.
 */
export const KICKER = { x: -24.6, z: -10.0, steh: 2.1, nah: 3.8, hoch: 1.05 };
/** Spielfeld (Backend kicker.js TISCH und STANGEN gleich halten). */
export const KICKER_TISCH = { l: 2.4, b: 1.36, tor: 0.44, ball: 0.05, fuss: 0.032 };
export const KICKER_STANGEN = [
  { x: -1.05, seite: 0, n: 1, abstand: 0 },
  { x: -0.75, seite: 0, n: 2, abstand: 0.36 },
  { x: -0.45, seite: 1, n: 3, abstand: 0.36 },
  { x: -0.15, seite: 0, n: 5, abstand: 0.24 },
  { x: 0.15, seite: 1, n: 5, abstand: 0.24 },
  { x: 0.45, seite: 0, n: 3, abstand: 0.36 },
  { x: 0.75, seite: 1, n: 2, abstand: 0.36 },
  { x: 1.05, seite: 1, n: 1, abstand: 0 },
];
export const KICKER_WEG = KICKER_STANGEN.map((s) => Math.min(s.n === 1 ? 0.3 : 9, KICKER_TISCH.b / 2 - ((s.n - 1) / 2) * s.abstand - KICKER_TISCH.fuss - 0.012));
export const KICKER_SCHUSS_MS = 220;
/** Querlage der Figuren einer Stange bei Stellung c (−1 … 1). */
export function kickerFiguren(i, c) {
  const s = KICKER_STANGEN[i];
  const aus = [];
  for (let k = 0; k < s.n; k += 1) aus.push((k - (s.n - 1) / 2) * s.abstand + c * KICKER_WEG[i]);
  return aus;
}
/** Welche Seite des Kickers liegt an (x, z) näher? (0: bei −z) */
export const kickerSeiteBei = (x, z) => (z < KICKER.z ? 0 : 1);
