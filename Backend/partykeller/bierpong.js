// partykeller/bierpong.js — die Regeln des Bierpong-Tischs. Rein: ein Zustand, Funktionen darauf, ohne Netz testbar;
// keller.js ruft sie auf und verschickt, was geschah.
//
// Tischmaß in Metern, Mitte (0 | 0): x längs (Seite 0 steht bei −x), y quer. An jedem Ende stehen sechs Becher im
// Dreieck (drei hinten, zwei, einer — die Spitze zeigt zur Mitte). Wer an einem Ende steht, wirft auf die Becher des
// anderen Endes: Er zielt auf eine Stelle des Tischs, der Ball landet in der Nähe — je betrunkener, desto weiter
// daneben. Trifft er einen Becher, ist der weg, und wer an diesem Ende steht, trinkt. Sind alle sechs Becher eines
// Endes weg, hat die andere Seite gewonnen; kurz darauf wird neu aufgebaut.
//
// Züge (seit Runde 46, 28.11.2026 — Nutzer: „richtiges Zugwechseln einbauen“): Nach jedem Wurf ist das andere Ende
// dran. Steht dort niemand, darf das eigene Ende gleich wieder (allein üben). Solange ein Ball fliegt, wirft niemand
// (vorher überschrieb ein zweiter Wurf den ersten in der Luft — der Ball verschwand, sein Becher blieb stehen).
// Jedes Spiel trägt die Zeit seines Aufbaus (seit): so erkennen die Seiten einen alten Stand und ignorieren ihn.
// (Frontend: pages/Partykeller/bierpong.js — TISCH und becherOrte gleich halten.)

// (seit 25.11.2026 größer: Tisch, Becher und ihre Abstände im selben Verhältnis, die Streuung ebenso)
const TISCH = { l: 1.6, b: 0.55, becher: 0.075 };
const BECHER = 6;
const STREUUNG = 0.041; // so weit streut ein nüchterner Wurf im Mittel (Meter)
const STREUUNG_JE_STUFE = 0.016; // je Stufe Rausch kommt das dazu
const NEU_MS = 6000; // so lange nach dem Sieg steht der Tisch, bevor neu aufgebaut wird
const FLUG_MS = 800; // so lange ist ein Ball in der Luft (Frontend FLUG_S 0,75 s, etwas Luft) — dann erst der nächste

/** Wo die Becher eines Endes stehen: [[x, y], …] im Tischmaß. */
function becherOrte(seite) {
  const v = seite ? 1 : -1;
  const hinten = TISCH.l - 0.19;
  const reihe = 0.142;
  return [[hinten, -0.164], [hinten, 0], [hinten, 0.164], [hinten - reihe, -0.082], [hinten - reihe, 0.082], [hinten - 2 * reihe, 0]].map(([x, y]) => [v * x, y]);
}

/** Neuer Aufbau. seit: Zeit des Aufbaus (ms); dran: welches Ende anfängt (null = wer zuerst wirft). */
function neu(seit = 0, dran = null) {
  return { b: [Array(BECHER).fill(1), Array(BECHER).fill(1)], sg: null, neuAb: 0, nr: 0, dran: dran === 0 || dran === 1 ? dran : null, fliegtBis: 0, seit };
}

/**
 * Darf `seite` jetzt werfen? besetzt: [bool, bool] — steht gerade jemand am Ende 0 bzw. 1.
 * → null (ja) oder der Grund: "aus" (Spiel entschieden), "fliegt" (ein Ball ist in der Luft), "zug" (das andere Ende ist dran).
 */
function darf(st, seite, besetzt, jetzt) {
  if (st.sg !== null) return "aus";
  if (jetzt < (st.fliegtBis || 0)) return "fliegt";
  if (st.dran !== null && st.dran !== seite && besetzt && besetzt[st.dran]) return "zug";
  return null;
}

/** Ungefähr normalverteilte Zahl um 0 (Summe aus vier Würfen), Streuung 1. */
function gauss(random) {
  return (random() + random() + random() + random() - 2) * 1.73;
}

/**
 * Ein Wurf von `seite` auf die Stelle (zx | zy) des Tischs. rausch: Stufe des Werfers (0 … 6).
 * → { x, y, treffer, tisch, sieg } — wo der Ball landet, welcher Becher des anderen Endes getroffen ist (−1 = keiner),
 * ob er überhaupt auf dem Tisch landet und ob damit das Spiel entschieden ist. null, wenn `seite` gerade nicht werfen
 * darf (darf). besetzt: wie bei darf — ohne Angabe gelten beide Enden als besetzt.
 */
function wurf(st, seite, zx, zy, rausch, random, jetzt, besetzt = [true, true]) {
  if (darf(st, seite, besetzt, jetzt)) return null;
  const ziel = seite ? 0 : 1;
  const s = STREUUNG + STREUUNG_JE_STUFE * Math.max(0, Math.min(6, rausch || 0));
  // gezielt wird nur auf die fremde Hälfte (samt etwas Rand hinter dem Tisch); in der Länge streut ein Wurf stärker
  const vx = ziel ? 1 : -1;
  const gx = vx * Math.max(0.05, Math.min(TISCH.l + 0.25, vx * zx));
  const gy = Math.max(-TISCH.b - 0.25, Math.min(TISCH.b + 0.25, zy));
  const x = Math.round((gx + gauss(random) * s * 1.4) * 1000) / 1000;
  const y = Math.round((gy + gauss(random) * s) * 1000) / 1000;
  let treffer = -1;
  let nah = TISCH.becher;
  becherOrte(ziel).forEach(([bx, by], i) => {
    const d = Math.hypot(bx - x, by - y);
    if (st.b[ziel][i] && d <= nah) {
      nah = d;
      treffer = i;
    }
  });
  st.nr += 1;
  st.fliegtBis = jetzt + FLUG_MS;
  st.dran = seite ? 0 : 1; // jetzt das andere Ende (steht dort niemand, darf dieses gleich wieder: darf)
  let sieg = false;
  if (treffer >= 0) {
    st.b[ziel][treffer] = 0;
    if (!st.b[ziel].some(Boolean)) {
      st.sg = seite;
      st.neuAb = jetzt + NEU_MS;
      sieg = true;
    }
  }
  return { x, y, treffer, ziel, tisch: Math.abs(x) <= TISCH.l && Math.abs(y) <= TISCH.b, sieg };
}

/** Was alle vom Tisch sehen (seit + nr ordnen die Stände: ein älterer wird auf den Seiten ignoriert). */
const sicht = (st) => ({ b: [[...st.b[0]], [...st.b[1]]], sg: st.sg, nr: st.nr, dran: st.dran, seit: st.seit || 0 });

module.exports = { TISCH, BECHER, NEU_MS, FLUG_MS, STREUUNG, STREUUNG_JE_STUFE, becherOrte, neu, darf, wurf, sicht };
