// partykeller/darts.js — die zwei Dartscheiben im Spaßraum (Runde 38): Punkte, Streuung, Runden. Rein, ohne Netz.
//
// Wer an der Wurflinie einer Scheibe steht, zielt im Browser (das Ziel wackelt mit dem Rausch) und schickt die Stelle
// der Scheibe, auf die er zielt (u nach rechts, v nach oben, Meter ab der Mitte). Der Server lässt den Pfeil in der
// Nähe landen — nüchtern streut er wenig, betrunken mehr — und zählt die Punkte wie auf einer echten Scheibe: Felder
// 1–20, Doppel- und Dreifachring, Bull (25) und Bullseye (50). Drei Pfeile sind eine Runde; die beste Runde des
// Abends kommt an die Tafel.
// (Frontend: pages/Partykeller/spassSpiele.js DARTS_SCHEIBE und ZAHLEN gleich halten — Maße wie das gemalte Bild in
// scene/spassSpiele3d.js.)

/** Maße der Scheibe in Metern (Halbmesser): außen bemalt, Doppelring, Dreifachring, Bull, Bullseye. */
const SCHEIBE = { r: 0.42, doppel: [0.3024, 0.3276], dreifach: [0.1848, 0.21], bull: 0.0336, auge: 0.0168 };
/** Felder im Uhrzeigersinn, oben beginnend (wie auf jeder Scheibe). */
const ZAHLEN = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const STREUUNG = 0.024; // so weit streut ein nüchterner Wurf im Mittel (Meter)
const STREUUNG_JE_STUFE = 0.011; // je Stufe Rausch kommt das dazu
const PFEILE = 3;

/** Punkte an der Stelle (u, v) der Scheibe. → { p, feld } (feld: „T20“, „D5“, „7“, „25“, „Bull“ oder „—“) */
function punkte(u, v) {
  const r = Math.hypot(u, v);
  if (r <= SCHEIBE.auge) return { p: 50, feld: "Bull" };
  if (r <= SCHEIBE.bull) return { p: 25, feld: "25" };
  if (r > SCHEIBE.doppel[1]) return { p: 0, feld: "—" };
  // Winkel im Uhrzeigersinn ab oben; jedes Feld ist 18° breit und um die Senkrechte zentriert
  const w = Math.atan2(u, v);
  const s = ((Math.round(w / ((Math.PI * 2) / 20)) % 20) + 20) % 20;
  const z = ZAHLEN[s];
  if (r > SCHEIBE.doppel[0]) return { p: 2 * z, feld: `D${z}` };
  if (r > SCHEIBE.dreifach[0] && r <= SCHEIBE.dreifach[1]) return { p: 3 * z, feld: `T${z}` };
  return { p: z, feld: String(z) };
}

/** Ungefähr normalverteilte Zahl um 0 (Summe aus vier Würfen), Streuung 1. */
const gauss = (random) => (random() + random() + random() + random() - 2) * 1.73;

/**
 * Ein Wurf auf die Stelle (zu, zv), rausch: Stufe des Werfers (0 … 6). Gezielt wird höchstens knapp neben die Scheibe.
 * → { u, v, p, feld }
 */
function wurf(zu, zv, rausch, random) {
  const s = STREUUNG + STREUUNG_JE_STUFE * Math.max(0, Math.min(6, rausch || 0));
  const gu = Math.max(-0.6, Math.min(0.6, Number.isFinite(zu) ? zu : 0));
  const gv = Math.max(-0.6, Math.min(0.6, Number.isFinite(zv) ? zv : 0));
  const u = Math.round((gu + gauss(random) * s) * 1000) / 1000;
  const v = Math.round((gv + gauss(random) * s) * 1000) / 1000;
  // daneben (hinter der bemalten Fläche) bleibt er im Brett stecken; ganz daneben fällt er herunter
  return { u, v, ...punkte(u, v) };
}

/** Neue Runde an einer Scheibe. */
const neueRunde = (id, name, jetzt) => ({ id, name, pfeile: [], summe: 0, zuletzt: jetzt });
/** Ist die Runde dieser Scheibe fertig (drei Pfeile)? */
const fertig = (runde) => !runde || runde.pfeile.length >= PFEILE;

/** Was alle von den Scheiben sehen: je Scheibe wer wirft und wo die Pfeile stecken. */
const sicht = (scheiben) => scheiben.map((r) => (r ? { id: r.id, name: r.name, pfeile: r.pfeile.map((p) => ({ u: p.u, v: p.v, p: p.p, feld: p.feld })), summe: r.summe } : null));

module.exports = { SCHEIBE, ZAHLEN, STREUUNG, STREUUNG_JE_STUFE, PFEILE, punkte, wurf, neueRunde, fertig, sicht };
