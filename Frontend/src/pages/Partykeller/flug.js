// flug.js — „Dach auf“: die Zeitleiste, nach der das Dach aufgeht, die Tanzfläche abhebt und wieder landet.
// Der Server merkt sich nur, seit wann es läuft und wann der DJ landen will (party.flug { ab, runter },
// Backend/partykeller/party.js); alles andere rechnet jeder Browser aus der Zeit seit `ab` — so sehen alle dasselbe,
// auch wer später kommt. Rein, ohne three.js.
//
// Seit 25.11.2026 bestimmt der DJ, wann es wieder hinuntergeht (Aktion „landen“). Drückt er nicht, landet die Fläche
// nach FLUG_MAX_S von selbst.
import { bahnDauer, bahnStand } from "./achterbahn.js";
import { KIPP, kippStand } from "./kippen.js";

/** Abschnitte in Sekunden seit dem Start. Sinken und Schließen des Dachs zählen ab dem Landen (`runter`). */
export const FLUG = {
  dachAuf: [1, 7.5], // das Dach fährt auseinander
  steigen: [8, 16], // die Tanzfläche steigt (bis dahin zählt die Leinwand herunter: Zeit, um hinaufzukommen)
  sinken: 8, // so lange sinkt sie
  dachZu: [7.5, 14], // danach schließt das Dach (Sekunden nach dem Landen)
  feuerwerkAb: 11, // ab hier steigen Raketen, solange die Fläche oben ist
  hoch: 15, // so hoch schwebt die Fläche (Meter über dem Saalboden; das Dach liegt auf 7,5)
};
/** So lange bleibt die Fläche höchstens oben (ab Start), wenn der DJ nicht landet — wie FLUG_MAX_MS im Backend. */
export const FLUG_MAX_S = 180;
/** So lange dauert es vom Landen bis das Dach zu ist — wie FLUG_ENDE_MS im Backend. */
export const FLUG_ENDE_S = 14.5;

const weich = (t, a, b) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/**
 * Stand des Ablaufs zur Zeit `sek` seit dem Start (null, wenn nichts läuft). runter: Sekunde, in der das Sinken
 * beginnt (vom DJ ausgelöst; ohne Angabe FLUG_MAX_S).
 * → {
 *   sek, runter,
 *   offen: 0…1 wie weit das Dach offen ist,
 *   hoehe: Meter, um die die Tanzfläche über dem Boden schwebt,
 *   oben: sie schwebt auf voller Höhe (der DJ kann landen),
 *   gesperrt: der Rand der Fläche ist eine Grenze (niemand kommt hinauf oder herunter),
 *   gelaender: 0…1 wie weit das Geländer ausgefahren ist,
 *   zaehler: Sekunden bis zum Abheben (nur davor, sonst null),
 * }
 */
export function flugStand(sek, runter = FLUG_MAX_S) {
  // vor dem Ende des Steigens geht es nicht wieder hinunter
  const r = Math.max(FLUG.steigen[1], Number.isFinite(runter) ? runter : FLUG_MAX_S);
  if (!Number.isFinite(sek) || sek < 0 || sek >= r + FLUG_ENDE_S) return null;
  const offen = Math.min(weich(sek, ...FLUG.dachAuf), 1 - weich(sek, r + FLUG.dachZu[0], r + FLUG.dachZu[1]));
  const auf = weich(sek, ...FLUG.steigen);
  const ab = weich(sek, r, r + FLUG.sinken);
  // oben wiegt sich die Fläche ein wenig (hört mit dem Sinken auf, damit die Höhe nicht springt)
  const wiegen = 0.12 * Math.sin((sek - FLUG.steigen[1]) * 0.9) * weich(sek, FLUG.steigen[1], FLUG.steigen[1] + 2) * (1 - ab);
  const hoehe = Math.max(0, FLUG.hoch * Math.min(auf, 1 - ab) + wiegen);
  const gesperrt = sek >= FLUG.steigen[0] && sek < r + FLUG.sinken;
  const gelaender = Math.min(weich(sek, FLUG.steigen[0] - 1, FLUG.steigen[0]), 1 - weich(sek, r + FLUG.sinken, r + FLUG.sinken + 1));
  return { sek, runter: r, offen, hoehe, oben: sek >= FLUG.steigen[1] && sek < r, gesperrt, gelaender, zaehler: sek < FLUG.steigen[0] ? FLUG.steigen[0] - sek : null };
}

/**
 * Abfahrt (party.flug.unten, Server: pk:event abfahrt): dieselbe Zeitleiste, aber die Plattformen fahren nach unten
 * in die Halle unter dem Keller (scene/unterwelt.js) — so tief hängen sie dort unter dem Saalboden. Das Dach bleibt zu.
 */
export const UNTEN = { tief: 90 };

/**
 * Umlauf in der Halle: Sobald die Plattformen unten angekommen sind, kreisen sie um den Kern — ein Umlauf dauert
 * UMLAUF.runde Sekunden, die ersten UMLAUF.anlauf Sekunden beschleunigt er sanft. (Gezeichnet wird es umgekehrt: Die
 * Halle dreht sich um die Achse des Kerns, scene/unterwelt.js.) → Winkel im Bogenmaß zur Sekunde `sek` der Abfahrt.
 */
export const UMLAUF = { ab: FLUG.steigen[1] + 1, runde: 48, anlauf: 6 };
export function umlaufWinkel(sek) {
  const t = Math.max(0, (Number.isFinite(sek) ? sek : 0) - UMLAUF.ab);
  return ((Math.PI * 2) / UMLAUF.runde) * (t < UMLAUF.anlauf ? (t * t) / (2 * UMLAUF.anlauf) : t - UMLAUF.anlauf / 2);
}

/**
 * Der Wal aus Licht in der Halle: taucht alle WAL.alle Sekunden aus dem Wasser, springt in einem Bogen über die
 * Tanzfläche und taucht wieder ein (WAL.dauer Sekunden). Das erste Mal WAL.ab Sekunden nach dem Start der Abfahrt;
 * nicht mehr, sobald es wieder hinaufgeht. → { nr, p } (p: 0…1 entlang des Bogens) oder null.
 */
export const WAL = { ab: 27, alle: 50, dauer: 10 };
export function walStand(sek, runter = FLUG_MAX_S) {
  if (!Number.isFinite(sek) || sek < WAL.ab) return null;
  const nr = Math.floor((sek - WAL.ab) / WAL.alle);
  const seit = sek - WAL.ab - nr * WAL.alle;
  const start = WAL.ab + nr * WAL.alle;
  if (seit >= WAL.dauer || start + 2 > (Number.isFinite(runter) ? runter : FLUG_MAX_S)) return null;
  return { nr, p: seit / WAL.dauer };
}

/**
 * Stand aus dem Pult-Stand (party.flug { ab, runter, unten }) und der Serverzeit in ms. Bei einer Abfahrt ist
 * `unten` gesetzt, `hoehe` negativ (Meter unter dem Saalboden) und `offen` 0.
 */
export function flugJetzt(flug, serverJetzt) {
  if (!flug || !Number.isFinite(flug.ab)) return null;
  // Achterbahn (achterbahn.js): die Plattformen stehen nicht höher, sondern fahren als Zug — Lage in `bahn`. offen ist
  // die Dachluke (geht erst für die Rückkehr auf); oben bleibt aus (kein Feuerwerk, keine Drohnen, kein „Landen“).
  if (flug.bahn) {
    const b = bahnStand((serverJetzt - flug.ab) / 1000);
    if (!b) return null;
    return { sek: b.sek, runter: bahnDauer().runter, offen: b.luke, hoehe: 0, oben: false, gesperrt: b.gesperrt, gelaender: b.gelaender, zaehler: b.zaehler, bahn: b };
  }
  // Kippboden (kippen.js): nur die Tanzfläche hebt sich ein Stück und kippt; kein Geländer (wer rutscht, fällt), Dach zu
  if (flug.kipp !== undefined && flug.kipp !== null && flug.kipp !== false) {
    const k = kippStand((serverJetzt - flug.ab) / 1000, Number(flug.kipp) || 0);
    if (!k) return null;
    return { sek: k.sek, runter: KIPP.senken[0], offen: 0, hoehe: k.hub, oben: false, gesperrt: k.gesperrt, gelaender: 0, zaehler: k.zaehler, kipp: k };
  }
  const st = flugStand((serverJetzt - flug.ab) / 1000, Number.isFinite(flug.runter) ? (flug.runter - flug.ab) / 1000 : FLUG_MAX_S);
  if (!st || !flug.unten) return st;
  return { ...st, unten: true, offen: 0, hoehe: -(st.hoehe / FLUG.hoch) * UNTEN.tief };
}

/** Fester Zufall aus einer Zahl (0…1): alle im Saal sehen dieselben Raketen. */
const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return w - Math.floor(w);
};

/** Eine Rakete des Plans: wo sie aufsteigt und platzt (k = laufende Nummer, bestimmt alles Zufällige). */
function rakete(t, k) {
  const ueberLuke = k % 4 === 3;
  const winkel = zufall(k * 3.7) * Math.PI * 2;
  const weit = ueberLuke ? zufall(k * 5.1) * 7 : 27 + zufall(k * 5.1) * 16;
  return {
    t,
    dauer: 1.0 + zufall(k * 2.3) * 0.5,
    x: Math.sin(winkel) * weit,
    z: -2.4 + Math.cos(winkel) * weit * (ueberLuke ? 1 : 0.8),
    y0: ueberLuke ? 9 : 2,
    y1: ueberLuke ? 40 + zufall(k * 7.9) * 9 : 23 + zufall(k * 7.9) * 15,
    farbe: zufall(k * 1.3),
    art: Math.floor(zufall(k * 9.7) * 4),
    gross: 0.8 + zufall(k * 4.4) * 0.5,
  };
}

/** So lang ist die Schleife des Feuerwerks: solange die Fläche oben ist, beginnt sie immer wieder von vorn. */
export const FEUERWERK_SCHLEIFE_S = 32;

/**
 * Der Plan des Feuerwerks — für alle gleich. → { schleife, finale }:
 *   schleife: Raketen einer Runde (t = Sekunden seit Beginn der Runde, 0 … FEUERWERK_SCHLEIFE_S); die erste Runde
 *     beginnt bei FLUG.feuerwerkAb, danach wiederholt sie sich, bis es hinuntergeht
 *   finale: dichte Folge zum Abschied (t = Sekunden nach dem Landen)
 * Jede Rakete: { t, dauer (Steigzeit), x, z, y0, y1 (Höhe des Platzens), farbe: 0…1, art: 0 Kugel | 1 Ring |
 * 2 Weide | 3 Doppelt, gross }. Die meisten steigen rund um das Haus auf; jede vierte platzt hoch über der Luke,
 * damit man sie auch von unten sieht.
 */
export function feuerwerkPlan() {
  const schleife = [];
  let k = 0;
  for (let t = 0; t < FEUERWERK_SCHLEIFE_S; k += 1) {
    schleife.push(rakete(t, k));
    t += 0.38 + zufall(k * 6.1) * 0.44;
  }
  const finale = [];
  for (let t = 0.2; t < 4.6; k += 1) {
    finale.push(rakete(t, k));
    t += 0.1 + zufall(k * 6.1) * 0.09;
  }
  return { schleife, finale };
}

// ── Drohnen-Schau: Lichtpunkte am Himmel, die nacheinander Bilder formen ──────────────────────────────────────────
export const DROHNEN = 150;
/** So lange steht ein Bild, so lange dauert der Wechsel zum nächsten. */
export const DROHNEN_BILD_S = 7;
export const DROHNEN_WECHSEL_S = 2.2;

/** n Punkte gleichmäßig entlang eines Linienzugs ([[x, y], …]; geschlossen: der letzte Punkt verbindet zum ersten). */
function entlang(zug, n) {
  const laengen = [];
  let summe = 0;
  for (let i = 1; i < zug.length; i += 1) {
    const l = Math.hypot(zug[i][0] - zug[i - 1][0], zug[i][1] - zug[i - 1][1]);
    laengen.push(l);
    summe += l;
  }
  const aus = [];
  for (let k = 0; k < n; k += 1) {
    let rest = (k / n) * summe;
    let i = 0;
    while (i < laengen.length - 1 && rest > laengen[i]) {
      rest -= laengen[i];
      i += 1;
    }
    const f = laengen[i] > 0 ? rest / laengen[i] : 0;
    aus.push([zug[i][0] + (zug[i + 1][0] - zug[i][0]) * f, zug[i][1] + (zug[i + 1][1] - zug[i][1]) * f]);
  }
  return aus;
}
const bogen = (mx, my, r, w0, w1, schritte = 40) => Array.from({ length: schritte + 1 }, (_, i) => {
  const w = w0 + ((w1 - w0) * i) / schritte;
  return [mx + Math.cos(w) * r, my + Math.sin(w) * r];
});

/**
 * Die Bilder der Drohnen-Schau: je DROHNEN Punkte in einem Feld von etwa −1 … 1 (x nach rechts, y nach oben).
 * → [{ name, farbe, punkte }]
 */
export function drohnenBilder() {
  const herz = Array.from({ length: 81 }, (_, i) => {
    const t = (i / 80) * Math.PI * 2;
    return [(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + 0.1];
  });
  const stern = Array.from({ length: 11 }, (_, i) => {
    const w = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.42 : 1;
    return [Math.cos(w) * r, Math.sin(w) * r];
  });
  // Smiley: Kreis, zwei Augen, Mund — die Punkte werden auf die Teile verteilt
  const smiley = [...entlang(bogen(0, 0, 1, 0, Math.PI * 2, 60), 86), ...entlang(bogen(-0.36, 0.3, 0.12, 0, Math.PI * 2, 16), 14), ...entlang(bogen(0.36, 0.3, 0.12, 0, Math.PI * 2, 16), 14), ...entlang(bogen(0, -0.05, 0.58, Math.PI * 1.15, Math.PI * 1.85, 24), 36)];
  // Note: Kopf, Hals, Fähnchen
  const note = [...entlang(bogen(-0.3, -0.62, 0.3, 0, Math.PI * 2, 30), 54), ...entlang([[0, -0.62], [0, 0.95]], 50), ...entlang([[0, 0.95], [0.55, 0.62], [0.42, 0.2]], 46)];
  return [
    { name: "Herz", farbe: "#ff3f6e", punkte: entlang(herz, DROHNEN) },
    { name: "Stern", farbe: "#ffd34d", punkte: entlang(stern, DROHNEN) },
    { name: "Smiley", farbe: "#35e06a", punkte: smiley },
    { name: "Note", farbe: "#19d3c5", punkte: note },
    // seit 25.11.2026: Blitz und Krone
    { name: "Blitz", farbe: "#fff23a", punkte: entlang([[0.2, 1], [-0.55, 0.02], [-0.06, 0.02], [-0.28, -1], [0.55, 0.22], [0.08, 0.22], [0.2, 1]], DROHNEN) },
    { name: "Krone", farbe: "#ff9a1f", punkte: entlang([[-0.9, -0.62], [-0.9, 0.55], [-0.45, 0.02], [0, 0.8], [0.45, 0.02], [0.9, 0.55], [0.9, -0.62], [-0.9, -0.62]], DROHNEN) },
  ];
}

/**
 * Welches Bild die Drohnen `zeit` Sekunden nach ihrem Start zeigen. → { von, nach, anteil } — anteil 0…1: wie weit
 * der Wechsel von Bild `von` zu Bild `nach` ist (steht das Bild, sind beide gleich und anteil 0).
 */
export function drohnenStand(zeit, zahl) {
  const dauer = DROHNEN_BILD_S + DROHNEN_WECHSEL_S;
  const t = Math.max(0, zeit);
  const nr = Math.floor(t / dauer);
  const rest = t - nr * dauer;
  const von = ((nr % zahl) + zahl) % zahl;
  if (rest < DROHNEN_BILD_S) return { von, nach: von, anteil: 0 };
  return { von, nach: (von + 1) % zahl, anteil: weich(rest, DROHNEN_BILD_S, dauer) };
}
