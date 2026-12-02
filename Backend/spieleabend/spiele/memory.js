// spieleabend/spiele/memory.js — Memory für zwei bis vier: 24 Karten (12 Paare) liegen verdeckt auf dem Tisch.
//
// Schnittstelle wie in vierGewinnt.js beschrieben; dazu: sicht(z) zeigt ein Motiv nur, solange die Karte offen liegt
// (welche Karte wo liegt, verlässt den Server sonst nie), tick(z, jetzt) dreht ein falsches Paar nach ZEIGEN_MS wieder
// um und gibt den Zug weiter, animMs(z) sagt, wie lange der Browser für das Umdrehen braucht.
//
// Ablauf eines Zugs: erste Karte aufdecken, zweite aufdecken. Passt das Paar, bekommt man es (ein Punkt) und ist
// gleich noch einmal dran; passt es nicht, bleiben beide kurz offen liegen (alle dürfen sie sich merken) und der
// Nächste ist dran. Wer am Ende die meisten Paare hat, gewinnt (Gleichstand: unentschieden).
//
// Bots merken sich, was aufgedeckt wurde — je nach Stufe unterschiedlich gut (MERKEN).

const PAARE = 12;
const KARTEN = PAARE * 2;
const ZEIGEN_MS = 1500; // so lange bleibt ein falsches Paar offen liegen
const STUFEN = ["leicht", "mittel", "schwer"];
// Wahrscheinlichkeit, dass sich ein Bot an eine schon gesehene Karte erinnert
const MERKEN = { leicht: 0.35, mittel: 0.7, schwer: 1 };

function ersterAktiver(aktiv, ab) {
  for (let i = 0; i < aktiv.length; i += 1) {
    const p = (ab + i) % aktiv.length;
    if (aktiv[p]) return p;
  }
  return 0;
}

function neu({ beginner = 0, aktiv = [true, true, true, true], random = Math.random } = {}) {
  const a = [0, 1, 2, 3].map((i) => aktiv[i] !== false);
  // mischen (Fisher-Yates mit dem Zufall des Zimmers)
  const karten = Array.from({ length: KARTEN }, (_, i) => i >> 1);
  for (let i = KARTEN - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [karten[i], karten[j]] = [karten[j], karten[i]];
  }
  return {
    karten, // Motiv je Karte (0 … PAARE-1) — geheim
    gefunden: Array(KARTEN).fill(null), // Platz, der das Paar hat, oder null
    offen: [], // gerade aufgedeckte Karten dieses Zugs (höchstens zwei)
    gesehen: Array(KARTEN).fill(false), // schon einmal aufgedeckt (Gedächtnis der Bots)
    zuAb: 0, // falsches Paar: ab wann es wieder umgedreht wird (0 = keins)
    aktiv: a,
    amZug: ersterAktiver(a, beginner % 4),
    punkte: [0, 0, 0, 0],
    zuege: 0,
    letzter: null, // { platz, karten: [i, j], paar: bool, nr }
    fertig: false,
    sieger: null,
  };
}

/** Am Zug (null: Partie vorbei oder ein falsches Paar liegt noch offen). */
const amZug = (z) => (z.fertig || z.zuAb ? null : z.amZug);

function zug(z, platz, aktion, { jetzt = Date.now() } = {}) {
  if (z.fertig) return { ok: false, error: "Die Partie ist vorbei." };
  if (z.zuAb) return { ok: false, error: "Einen Moment — die Karten werden umgedreht." };
  if (platz !== z.amZug) return { ok: false, error: "Du bist nicht dran." };
  const i = aktion?.karte;
  if (!Number.isInteger(i) || i < 0 || i >= KARTEN) return { ok: false, error: "Diese Karte gibt es nicht." };
  if (z.gefunden[i] !== null) return { ok: false, error: "Das Paar ist schon weg." };
  if (z.offen.includes(i)) return { ok: false, error: "Die Karte liegt schon offen." };
  z.offen.push(i);
  z.gesehen[i] = true;
  z.zuege += 1;
  if (z.offen.length < 2) {
    z.letzter = { platz, karten: z.offen.slice(), paar: false, nr: z.zuege };
    return { ok: true };
  }
  const [a, b] = z.offen;
  const paar = z.karten[a] === z.karten[b];
  z.letzter = { platz, karten: [a, b], paar, nr: z.zuege };
  if (paar) {
    z.gefunden[a] = platz;
    z.gefunden[b] = platz;
    z.punkte[platz] += 1;
    z.offen = [];
    if (z.gefunden.every((g) => g !== null)) {
      z.fertig = true;
      const max = Math.max(...z.punkte);
      const beste = z.punkte.map((p, k) => (p === max && z.aktiv[k] ? k : -1)).filter((k) => k >= 0);
      z.sieger = beste.length === 1 ? beste[0] : null;
    }
    // Paar gefunden: gleich noch einmal dran
  } else {
    z.zuAb = jetzt + ZEIGEN_MS;
  }
  return { ok: true };
}

/** Falsches Paar wieder umdrehen und den Zug weitergeben. true = es hat sich etwas geändert. */
function tick(z, jetzt) {
  if (!z.zuAb || jetzt < z.zuAb) return false;
  z.zuAb = 0;
  z.offen = [];
  z.amZug = ersterAktiver(z.aktiv, (z.amZug + 1) % 4);
  return true;
}

/** Ein Platz ist gegangen (nur bei Spielen ohne Bots nötig; hier übernimmt sonst ein Bot). */
function verlassen(z, platz) {
  z.aktiv[platz] = false;
  if (z.amZug === platz && !z.fertig) {
    z.offen = [];
    z.amZug = ersterAktiver(z.aktiv, (platz + 1) % 4);
  }
}

function botZug(z, platz, stufe, random = Math.random) {
  if (z.fertig || z.zuAb || platz !== z.amZug) return null;
  const p = MERKEN[STUFEN.includes(stufe) ? stufe : "mittel"];
  const frei = [];
  for (let i = 0; i < KARTEN; i += 1) if (z.gefunden[i] === null && !z.offen.includes(i)) frei.push(i);
  if (!frei.length) return null;
  // woran sich der Bot gerade erinnert
  const bekannt = frei.filter((i) => z.gesehen[i] && random() < p);
  const eins = (liste) => liste[Math.floor(random() * liste.length)];
  if (z.offen.length === 1) {
    // zweite Karte: den Partner nehmen, wenn er sich an ihn erinnert
    const motiv = z.karten[z.offen[0]];
    const partner = bekannt.find((i) => z.karten[i] === motiv);
    if (partner !== undefined) return { karte: partner };
    // sonst lieber eine, die noch niemand gesehen hat (eine bekannte wäre sicher falsch)
    const neuK = frei.filter((i) => !z.gesehen[i]);
    return { karte: eins(neuK.length ? neuK : frei) };
  }
  // erste Karte: kennt er ein ganzes Paar, deckt er dessen erste Karte auf
  const nachMotiv = new Map();
  for (const i of bekannt) {
    const m = z.karten[i];
    if (nachMotiv.has(m)) return { karte: nachMotiv.get(m) };
    nachMotiv.set(m, i);
  }
  const neuK = frei.filter((i) => !z.gesehen[i]);
  return { karte: eins(neuK.length ? neuK : frei) };
}

const ende = (z) => (z.fertig ? { sieger: z.sieger } : null);

// Paar gefunden: die Karten wandern zum Spieler (dauert länger als bloßes Umdrehen)
const animMs = (z) => (z.letzter?.paar ? 1300 : 650);

function sicht(z) {
  return {
    // Motiv nur für offene und gefundene Karten, sonst null
    karten: z.karten.map((m, i) => (z.gefunden[i] !== null || z.offen.includes(i) ? m : null)),
    gefunden: z.gefunden.slice(),
    offen: z.offen.slice(),
    wartet: !!z.zuAb,
    aktiv: z.aktiv.slice(),
    amZug: z.amZug,
    punkte: z.punkte.slice(),
    zuege: z.zuege,
    letzter: z.letzter,
    fertig: z.fertig,
    sieger: z.sieger,
  };
}

module.exports = { id: "memory", name: "Memory", plaetze: 4, minSpieler: 2, PAARE, KARTEN, ZEIGEN_MS, neu, amZug, zug, tick, verlassen, botZug, ende, sicht, animMs };
