// anbau.js — der Anbau rechts neben der Bar: außen an der rechten Hauswand, hinter dem hinteren Ende der Bar.
// Runde 59 (Nutzer 30.11.2026: „O1 und O2 könnte man beide mit einer Tür neben der Bar unten erreichen“) baute dort ein
// Billardzimmer, von dem ein Lamellenvorhang in die Eisbar führte. Runde 60 (Nutzer 1.12.2026: „ich dachte eher, dass wir
// hinter die Bar einen neuen Flur machen mit den einzelnen Räumen statt direkt Billard und mit Lamellen zur Eisbar“):
// Die Tür in der Saalwand führt jetzt in einen FLUR, der hinter der Bar an der Hauswand entlangläuft; von ihm gehen
// einzelne Räume mit eigener Schiebetür ab — das Billardzimmer (hinten, der Saaltür gegenüber) und die Eisbar (vorn, mit
// Eisfläche zum Schlittschuhlaufen und Eishockey: ./eishockey.js). Zwischen beiden ist am Flur ein Stück Wand frei
// (z −7,9 … −3,1): Dahinter liegt ein ungenutztes Grundstück von 9,2 × 4,8 m für einen weiteren Raum.
//
// Maße, die Seite und Server teilen (Backend/partykeller/aussen.js FLAECHEN, EISBAR, BILLARD_ORT — Werte gleich halten;
// der Test Backend/partykeller/__tests__/billard.test.js vergleicht). Rein, ohne three.js.
//
// Warum die Saaltür hinten rechts (z −12 … −10,4) liegt: Die rechte Saalwand ist sonst belegt — von z −7,5 bis 3,5 stehen
// Barkeeper und Regale hinter dem Tresen, von 3,4 bis 6,7 die Treppe zur Empore (massiv bis zum Boden), ab 7,75 die Tür
// zum WC. Frei ist nur das Stück zwischen dem Ende der Bar und der Rückwand.

/**
 * Der ganze Anbau (äußerste Innenmaße): x0 = Außenseite der Saalschale (scene/aussen3d.js) + 1 cm, x1 = Innenseite der
 * Ostwand der Eisbar; z0 hinten (Bühnenseite), z1 vorn (die eigene Wand endet bei 5,48 — 6 cm vor der Wand des
 * WC-Anbaus, die bei klo.js KLO.z0 5,6 − 0,06 beginnt); hoch = Raumhöhe von Flur und Billardzimmer; wand = Dicke der
 * eigenen Wände.
 */
export const ANBAU = { x0: 20.31, x1: 43.6, z0: -14.18, z1: 5.36, hoch: 3.2, wand: 0.12 };
/** Flur an der Hauswand entlang (Innenmaße). */
export const FLUR = { x0: 20.31, x1: 22.71, z0: -14.18, z1: 5.36 };
/** Mitte der Wand zwischen Flur und Räumen. */
export const FLUR_WAND = 22.77;
/** Billardzimmer (Innenmaße). */
export const BILLARD_RAUM = { x0: 22.83, x1: 32.0, z0: -14.18, z1: -8.0 };
/** Eisbar, der Teil mit der Bar (Innenmaße; höher als der Rest). Sein Ostende gehört schon zur Eishalle. */
export const EIS_RAUM = { x0: 22.83, x1: 43.6, z0: -3.0, z1: 5.36, hoch: 4.6 };
/**
 * Eishalle (Runde 61, Nutzer 2.12.2026: „Eishockey in die Breite verlängern … nach hinten raus geht nicht, weil dort
 * dann Festival wegkommt … das Spielfeld dann von links nach rechts verlaufen lassen“): der Streifen östlich von
 * Billardzimmer und freiem Grundstück über die ganze Tiefe des Anbaus. Zusammen mit EIS_RAUM ein L — die Bar liegt im
 * kurzen Schenkel, die Eisfläche (./eishockey.js EIS) füllt den langen. x0 = Außenseite der Ostwand des Billardzimmers.
 */
export const EIS_HALLE = { x0: 32.12, x1: 43.6, z0: -14.18, z1: 5.36, hoch: 4.6 };
/** Die innere Ecke des L (dort stößt die Rückwand der Bar an die Westwand der Halle). */
export const EIS_ECKE = { x: EIS_HALLE.x0, z: EIS_RAUM.z0 };
/** Tür in der rechten Saalwand (x = 20) in den Flur. */
export const TUER_ANBAU = { z0: -12.0, z1: -10.4, hoch: 2.47 };
/** Türen vom Flur in die Räume (in der Wand bei FLUR_WAND). */
export const TUER_BILLARD = { z0: -11.9, z1: -10.5, hoch: 2.47 };
export const TUER_EIS = { z0: 0.5, z1: 1.9, hoch: 2.47 };
/** Billardtisch: Mitte der Spielfläche im Saal (die Längsachse liegt entlang x) und so nah muss man stehen, um einzusteigen. */
export const BILLARD_ORT = { x: 27.4, z: -11.1, nah: 3.2 };
/**
 * Eisbar: der Tresen vor der Rückwand (x0 … x1, z0 … z1), davor die Stelle zum Bestellen (x, z) und so nah muss man
 * stehen; keeper: wo der Barkeeper zwischen Tresen und Wand steht.
 */
export const EISBAR = { x: 26.4, z: 0.1, nah: 2.9, tresen: { x0: 24.2, x1: 28.6, z0: -1.6, z1: -0.85 }, keeper: { x: 26.4, z: -2.25 } };

const R = 0.45; // Blob-Radius (wie scene/saal.js BLOB)
/**
 * Begehbare Flächen (schon um den Blob-Radius kleiner) — hängen in ../aussen.js FLAECHEN mit drin. Auf Zentimeter gerundet:
 * 20,31 + 0,45 ergibt in JavaScript 20,7599…, der Server schreibt 20,76 (der Test vergleicht beide Listen genau).
 */
const cm = (v) => Math.round(v * 100) / 100;
const raum = (name, q) => ({ name, x0: q.x0 + R, x1: q.x1 - R, z0: q.z0 + R, z1: q.z1 - R });
const tuer = (name, t) => ({ name, x0: FLUR.x1 - R - 0.15, x1: FLUR_WAND + 0.06 + R + 0.15, z0: t.z0 + 0.3, z1: t.z1 - 0.3 });
export const ANBAU_FLAECHEN = [
  raum("flur", FLUR),
  raum("billard", BILLARD_RAUM),
  raum("eisbar", EIS_RAUM),
  raum("eishalle", EIS_HALLE),
  // Durchgänge: von der Saalfläche (x ≤ 19,4) bis in den Flur; vom Flur in die Räume
  { name: "tuerAnbau", x0: 19.0, x1: ANBAU.x0 + R + 0.15, z0: TUER_ANBAU.z0 + 0.4, z1: TUER_ANBAU.z1 - 0.4 },
  tuer("tuerBillard", TUER_BILLARD),
  tuer("tuerEis", TUER_EIS),
].map((f) => ({ name: f.name, x0: cm(f.x0), x1: cm(f.x1), z0: cm(f.z0), z1: cm(f.z1) }));

const drin = (q, x, z, rand = 0.15) => x > q.x0 - rand && x < q.x1 + rand && z > q.z0 - rand && z < q.z1 + rand;
/** Steht (x, z) im Flur (ohne den Durchgang in der Saalwand)? Saalebene vorausgesetzt. */
export const imFlur = (x, z) => x > FLUR.x0 - 0.05 && x <= FLUR_WAND && z > FLUR.z0 - 0.2 && z < FLUR.z1 + 0.15;
/** … im Billardzimmer? */
export const imBillardzimmer = (x, z) => x > FLUR_WAND && drin(BILLARD_RAUM, x, z);
/** … in der Eishalle (dem langen Schenkel der Eisbar)? Nach Westen ohne Rand: Dort liegt gleich das Billardzimmer. */
export const inEishalle = (x, z) => x > EIS_HALLE.x0 && x < EIS_HALLE.x1 + 0.15 && z > EIS_HALLE.z0 - 0.15 && z < EIS_HALLE.z1 + 0.15;
/** … in der Eisbar (Bar oder Eishalle)? */
export const inEisbar = (x, z) => x > FLUR_WAND && (drin(EIS_RAUM, x, z) || inEishalle(x, z));
/** … irgendwo im Anbau (Flur, Billardzimmer oder Eisbar)? */
export const imAnbau = (x, z) => imFlur(x, z) || imBillardzimmer(x, z) || inEisbar(x, z);
/** Steht (x, z) an der Tür in der Saalwand (davor im Saal oder dahinter im Flur)? Dann fährt sie auf. */
export const anAnbauTuer = (x, z) => Math.abs(x - 20) < 2.1 && Math.abs(z - (TUER_ANBAU.z0 + TUER_ANBAU.z1) / 2) < 1.6;
const anTuer = (t, x, z) => Math.abs(x - FLUR_WAND) < 1.75 && Math.abs(z - (t.z0 + t.z1) / 2) < 1.5;
/** Steht (x, z) an der Tür zum Billardzimmer bzw. zur Eisbar (im Flur davor oder im Raum dahinter)? */
export const anBillardTuer = (x, z) => anTuer(TUER_BILLARD, x, z);
export const anEisTuer = (x, z) => anTuer(TUER_EIS, x, z);

/**
 * Grenzen für die Kamera hinter der Figur (wie bei den VIP-Räumen): in einem Durchgang ein schmaler Gang durch die Tür
 * (so geht sie mit hindurch, statt beim Wechsel der Wände zu springen), sonst der Raum, in dem man steht.
 * → { x0, x1, z0, z1, eng (im Durchgang: die Kamera rückt nah heran), hoch (Raumhöhe) } oder null (nicht im Anbau und
 * nicht an seiner Tür).
 */
export function anbauKamera(x, z) {
  const tz = (TUER_ANBAU.z0 + TUER_ANBAU.z1) / 2;
  if (x > 19.15 && x < ANBAU.x0 + 0.7 && Math.abs(z - tz) < 1.0) return { x0: 16.5, x1: FLUR.x1, z0: TUER_ANBAU.z0 + 0.05, z1: TUER_ANBAU.z1 - 0.05, eng: true, hoch: ANBAU.hoch };
  if (!imAnbau(x, z)) return null;
  for (const [t, q] of [[TUER_BILLARD, BILLARD_RAUM], [TUER_EIS, EIS_RAUM]]) {
    if (Math.abs(x - FLUR_WAND) < 0.75 && z > t.z0 - 0.1 && z < t.z1 + 0.1) return { x0: FLUR.x0, x1: q.x0 + 3.2, z0: t.z0 + 0.05, z1: t.z1 - 0.05, eng: true, hoch: ANBAU.hoch };
  }
  // Eisbar: das Rechteck um das ganze L; aus dem Viertel hinter der inneren Ecke (Billardzimmer, freies Grundstück) hält
  // sie eckeFrei heraus. weit: so weit darf die Kamera zurück (die Halle ist groß und hoch — sonst gilt im Anbau 3 m).
  if (inEisbar(x, z)) return { x0: EIS_RAUM.x0, x1: EIS_HALLE.x1, z0: EIS_HALLE.z0, z1: EIS_HALLE.z1, hoch: EIS_HALLE.hoch, weit: 4.6, ecke: { x: EIS_ECKE.x + 0.35, z: EIS_ECKE.z + 0.35 } };
  if (imBillardzimmer(x, z)) return { ...BILLARD_RAUM, hoch: ANBAU.hoch };
  return { ...FLUR, hoch: ANBAU.hoch };
}

/**
 * Kamera in einem L-förmigen Raum: Liegt sie (kx, kz) im gesperrten Viertel (x < ecke.x und z < ecke.z), rückt sie auf
 * der Linie zur Figur (fx, fz) so weit heran, bis sie es verlässt — die Sicht auf die Figur bleibt frei, und es springt
 * nichts, wenn man um die Ecke läuft. → [x, z]
 */
export function eckeFrei(ecke, fx, fz, kx, kz) {
  if (!ecke || kx >= ecke.x || kz >= ecke.z) return [kx, kz];
  const tx = fx >= ecke.x ? (fx - ecke.x) / (fx - kx) : 0;
  const tz = fz >= ecke.z ? (fz - ecke.z) / (fz - kz) : 0;
  const t = Math.max(0, Math.min(1, Math.max(tx, tz)));
  return [fx + (kx - fx) * t, fz + (kz - fz) * t];
}

/**
 * Musik im Anbau (Faktor wie aussen.js musikFaktor): durch die Saalwand gedämpft, bei offener Saaltür lauter — im Flur am
 * deutlichsten, in den Räumen dahinter weniger; die Eisbar liegt am weitesten weg und ist am leisesten.
 */
export function anbauLaut(x, z, tuerOffen) {
  const auf = Math.max(0, Math.min(1, tuerOffen || 0));
  if (inEisbar(x, z)) return 0.2 + 0.1 * auf;
  if (imBillardzimmer(x, z)) return 0.28 + 0.27 * auf;
  return 0.36 + 0.39 * auf;
}
