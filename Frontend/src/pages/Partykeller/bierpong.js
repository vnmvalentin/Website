// bierpong.js — der Bierpong-Tisch: Maße und Lage, die Seite und Server teilen (Backend/partykeller/bierpong.js TISCH,
// becherOrte und keller.js PONG — Werte gleich halten). Rein, ohne three.js.
//
// Gespielt wird ohne Anmelden am Tisch: Wer hinter einem Ende steht, zielt mit dem Fadenkreuz auf die Becher am anderen
// Ende und wirft mit E. Der Server lässt den Ball in der Nähe landen (je betrunkener, desto weiter daneben).

/** Tischmaß in Metern: Mitte (0 | 0), x längs (Seite 0 bei −x), y quer. l/b: halbe Länge und Breite; becher: Radius. */
export const TISCH = { l: 1.6, b: 0.55, becher: 0.075 };
/** Lage im Saal: Tischmitte, Höhe der Platte, so nah muss man zum Werfen stehen. */
export const PONG = { x: -5.6, z: 9.6, hoch: 0.78, nah: 3.8 };
export const BECHER = 6;
/** So lange fliegt der Ball (Sekunden). */
export const FLUG_S = 0.75;

/** Wo die Becher eines Endes stehen: [[x, y], …] im Tischmaß (drei hinten, zwei, einer — die Spitze zur Mitte). */
export function becherOrte(seite) {
  const v = seite ? 1 : -1;
  const hinten = TISCH.l - 0.19;
  const reihe = 0.142;
  return [[hinten, -0.164], [hinten, 0], [hinten, 0.164], [hinten - reihe, -0.082], [hinten - reihe, 0.082], [hinten - 2 * reihe, 0]].map(([x, y]) => [v * x, y]);
}

/**
 * Steht man an der Stelle (x, z) des Saals an einem Ende des Tischs? → 0 | 1 (die eigene Seite) oder null.
 * (Wie der Server: nah genug und hinter einem Ende, nicht an der Längsseite.)
 */
export function endeBei(x, z) {
  const dx = x - PONG.x;
  if (Math.hypot(dx, z - PONG.z) > PONG.nah || Math.abs(dx) < TISCH.l - 0.15) return null;
  return dx > 0 ? 1 : 0;
}

/**
 * Ist der Stand `neu` (vom Server: { b, sg, nr, dran, seit }) mindestens so aktuell wie `alt`? Seit Runde 46 trägt
 * jedes Spiel die Zeit seines Aufbaus (seit) und zählt die Würfe (nr) — ein älterer Stand (etwa aus einem Vollbild,
 * das unterwegs überholt wurde) stellte sonst schon abgeräumte Becher wieder hin.
 */
export function standNeuer(neu, alt) {
  if (!alt) return true;
  const sn = Number(neu?.seit) || 0;
  const sa = Number(alt.seit) || 0;
  if (sn !== sa) return sn > sa;
  return (Number(neu?.nr) || 0) >= (Number(alt.nr) || 0);
}

/**
 * Wer ist dran (Server: Backend/partykeller/bierpong.js darf)? meine: eigenes Ende (0 | 1); amEnde: [bool, bool] — steht
 * an diesem Ende jemand. → "ich" (werfen) | "andere" (das andere Ende ist dran) | "aus" (Spiel entschieden).
 */
export function zugVon(stand, meine, amEnde) {
  if (!stand) return "ich";
  if (stand.sg !== null && stand.sg !== undefined) return "aus";
  const d = stand.dran;
  if (d !== 0 && d !== 1) return "ich";
  return d === meine || !amEnde?.[d] ? "ich" : "andere";
}

/** Höhe des Balls über der Tischplatte nach dem Anteil p (0…1) seines Flugs: ein Bogen von der Hand zum Tisch. */
export function ballHoch(p, start) {
  const q = Math.max(0, Math.min(1, p));
  return start * (1 - q) + 1.1 * 4 * q * (1 - q) * 0.5;
}
