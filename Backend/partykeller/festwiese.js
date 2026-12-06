// partykeller/festwiese.js — die Festwiese direkt hinter dem Club (seit Runde 60, 1.12.2026: zu Fuß außen um das Haus
// herum; in Runde 59 lag sie hinter der Stadt und war nur per Taxi zu erreichen). Rein, ohne Netz. Was der Server dort
// entscheidet: wer in welcher Gondel des Riesenrads sitzt und wann sie unten ist, welche Runden an der Schießbude in
// die Bestenliste kommen und welches Kuscheltier es dafür gibt, und wo der Bierstand steht.
// (Frontend: pages/Partykeller/festwiese.js und feld.js RIESENRAD — Werte gleich halten, der Test vergleicht.)

/** Riesenrad: Lage, Größe und Gondeln (Frontend feld.js RIESENRAD). */
const RIESENRAD = { x: 43, z: -46, r: 20, mitte: 24, gondeln: 16 };
/** Fahrt: Tempo (rad/s), zwei Plätze je Gondel, Vorlauf (s) bis zum Einsteigen, Tor (so nah), wo man aussteigt. */
const RAD_FAHRT = { tempo: 0.1, plaetze: 2, vorlauf: 2.5, tor: { x: 43, z: -37.5 }, nah: 3.6, aus: { x: 45.2, z: -36.9 } };
const RAD_RUNDE_MS = Math.round(((Math.PI * 2) / RAD_FAHRT.tempo) * 1000);
/**
 * Begehbare Wiese (Frontend festwiese.js WIESE_FLAECHEN; aussen.js hängt sie an FLAECHEN): der Platz hinter dem Haus,
 * die Gasse an der rechten Hausseite, der Weg an der Fahrbahn (schließt an den Gehweg an).
 */
const FESTWIESE = { x0: 9.5, x1: 61.5, z0: -61.5, z1: -16.4 };
const WIESE_FLAECHEN = [
  { name: "festwiese", ...FESTWIESE },
  { name: "wieseGasse", x0: 45.4, x1: 51.8, z0: -16.4, z1: 14.9 },
  { name: "wieseWeg", x0: 22.5, x1: 51.8, z0: 14.9, z1: 20.5 },
];
/** Gehört die Stelle zur Festwiese (Platz, Gasse oder Weg)? (Frontend festwiese.js aufWiese) */
const aufWiese = (x, z) => (z < -15 && x > 8.5) || x > 44.85 || (x > 23.05 && z > 14.15);
/** Bierstand am Platz: Stelle vor der Theke, so nah muss man stehen (Frontend festwiese.js BIERSTAND.bar). */
const WIESE_BAR = { x: 57.6, z: -24, nah: 3 };
/**
 * Buden in der Gasse, die etwas zu essen verkaufen (Runde 84, Nutzer 4.12.2026: „die stände von der festwiese sollten
 * auch sachen verkaufen (zuckerwatte und crepe)“). x/z: Stelle vor der Theke (Gasse, Vorderkante der Buden bei x 52,3),
 * nah: so nah muss man stehen; sorten: was es dort gibt; bisse: so oft beißt man ab; nuechtern: so viel nimmt jeder
 * Biss vom Rausch (Döner 0,5 — Zuckerwatte ist nur Zucker). Frontend festwiese.js BUDEN_ESSEN gleich halten (Test).
 */
const BUDEN_ESSEN = {
  zuckerwatte: { x: 51.2, z: -8.5, nah: 2.6, bisse: 5, nuechtern: 0, sorten: ["rosa", "blau", "bunt"] },
  crepe: { x: 51.2, z: 8.5, nah: 2.6, bisse: 4, nuechtern: 0.25, sorten: ["schoko", "zimt", "apfel"] },
};

const ZWEI_PI = Math.PI * 2;
/** Winkel der Gondel k zur Serverzeit t (ms). */
function gondelWinkel(k, t) {
  return ((((t / 1000) * RAD_FAHRT.tempo + (k / RIESENRAD.gondeln) * ZWEI_PI) % ZWEI_PI) + ZWEI_PI) % ZWEI_PI;
}
/** Wann (ms, ≥ ab) ist Gondel k das nächste Mal ganz unten (Winkel 3π/2)? */
function gondelUnten(k, ab) {
  const fehlt = ((((Math.PI * 3) / 2 - gondelWinkel(k, ab)) % ZWEI_PI) + ZWEI_PI) % ZWEI_PI;
  return ab + Math.round((fehlt / RAD_FAHRT.tempo) * 1000);
}

/**
 * Einen Platz im Riesenrad finden. fahrten: laufende Fahrten [{ gondel, ab, leute: [id] }] (ab = wann man einsteigt).
 * Zu zweit: Steigt in einer Gondel erst einer ein und ist sie noch nicht unten, setzt man sich dazu. Sonst die nächste
 * freie Gondel, die frühestens nach dem Vorlauf unten ist. → { gondel, ab, bis, platz, neu }
 */
function radPlatz(fahrten, t) {
  const wartet = fahrten.find((f) => f.leute.length < RAD_FAHRT.plaetze && f.ab >= t + 600);
  if (wartet) return { gondel: wartet.gondel, ab: wartet.ab, bis: wartet.ab + RAD_RUNDE_MS, platz: wartet.leute.length, neu: false };
  const besetzt = new Set(fahrten.filter((f) => f.ab + RAD_RUNDE_MS > t).map((f) => f.gondel));
  let best = null;
  for (let k = 0; k < RIESENRAD.gondeln; k += 1) {
    if (besetzt.has(k)) continue;
    const ab = gondelUnten(k, t + RAD_FAHRT.vorlauf * 1000);
    if (!best || ab < best.ab) best = { gondel: k, ab };
  }
  if (!best) return null;
  return { gondel: best.gondel, ab: best.ab, bis: best.ab + RAD_RUNDE_MS, platz: 0, neu: true };
}

/**
 * Schießbude (Frontend festwiese.js SCHIESSBUDE): Stand an der Theke, Schuss je Runde, Zeit, beste Runden, höchste
 * Punktzahl eines Ziels (seit Runde 60 fünf: die goldenen Enten), Preise: ab so vielen Punkten welches Kuscheltier
 * (keller.js TEILE_GEWINN: 14 Bär, 15 Hase, 16 Ente).
 */
const SCHIESSBUDE = { stand: { x: 14.0, z: -30 }, nah: 2.4, schuss: 10, sek: 30, best: 5, punkteMax: 5, preis: [{ ab: 12, ding: 16 }, { ab: 20, ding: 15 }, { ab: 28, ding: 14 }] };
const SCHIESS_MAX = SCHIESSBUDE.schuss * SCHIESSBUDE.punkteMax;
/** Welches Kuscheltier gibt es für so viele Punkte? → Nummer oder 0 */
const schiessPreis = (punkte) => SCHIESSBUDE.preis.reduce((ding, p) => (punkte >= p.ab ? p.ding : ding), 0);
/**
 * Ist das Ergebnis einer Runde möglich? (Getroffen wird im Browser — der Server prüft nur, dass Zahlen und Zeit passen.)
 * sek: wie lange die Runde beim Server lief. → { punkte, treffer } oder null
 */
function schiessErgebnis(daten, sek) {
  const treffer = Math.floor(Number(daten.treffer));
  const punkte = Math.floor(Number(daten.punkte));
  if (!Number.isFinite(treffer) || !Number.isFinite(punkte)) return null;
  if (treffer < 0 || treffer > SCHIESSBUDE.schuss || punkte < treffer || punkte > treffer * SCHIESSBUDE.punkteMax) return null;
  // (die goldenen Enten sind nur zwei: mehr als zwei Fünfer je Runde gibt es nicht)
  if (punkte > 2 * 5 + Math.max(0, treffer - 2) * 3) return null;
  if (!(sek >= 1.5) || sek > SCHIESSBUDE.sek + 8) return null;
  return { punkte, treffer };
}

module.exports = { RIESENRAD, RAD_FAHRT, RAD_RUNDE_MS, FESTWIESE, WIESE_FLAECHEN, WIESE_BAR, BUDEN_ESSEN, aufWiese, SCHIESSBUDE, SCHIESS_MAX, schiessPreis, gondelWinkel, gondelUnten, radPlatz, schiessErgebnis };
