// Royallion — wie selten ist eine Antwort? Reine Rechnung ohne Speicher, damit sie sich testen lässt.
//
// Das Problem am Anfang: Ohne gesammelte Antworten weiß niemand, was „selten“ ist. Krillion löst das nicht mit Live-
// Stimmen, sondern mit einer vorab gebauten Bekanntheits-Liste (wie oft ein Wort in Texten vorkommt) plus Handarbeit
// (laut FAQ von krillion.io). Hier dasselbe Prinzip mit Daten, die die Seite schon hat:
//   1. Vorwissen: eine geschätzte Bekanntheit je Karte aus
//      • Nutzung in den Ranked-Kämpfen der Top-Spieler (Meta-Sammler der Stats-Seiten) — was gespielt wird, kennt man,
//      • Erscheinungsjahr — Karten von 2016 kennt jeder, neue weniger,
//      • bei „Win-Condition“ zusätzlich der Rang aus dem Deck-Baukasten (Hog Rider 1 … Minion Giant 25).
//      Das Vorwissen zählt wie VORWISSEN_STIMMEN echte Antworten, verteilt nach Bekanntheit.
//   2. Echte Antworten: Jede gültige Antwort aus dem Tagesspiel kommt dazu. Nach ein paar hundert Antworten bestimmen sie
//      das Bild fast allein, das Vorwissen ist dann nur noch ein Rest. Was viele nennen, wird von selbst „gewöhnlich“ —
//      auch ein Geheimtipp, der sich herumspricht.
//
// Die Stufe einer Antwort hängt daran, wie viel Anteil auf die Antworten entfällt, die HÄUFIGER genannt werden:
// liegt sie in der Masse (die ersten 50 % aller Nennungen) ist sie gewöhnlich, ganz hinten (die letzten 3 %) ein
// Champion. So passt sich die Rechnung an jede Fragengröße an, und wenn alle Antworten gleich oft fallen, ist keine
// besonders selten. Gleich häufige Antworten bekommen immer dieselbe Stufe.

//
// Antworten, die keine Karten sind (Arenen, Profis, Creator — arten.js): Dort gibt es keine Meta-Nutzung. Das Vorwissen
// ist der Wert „bekannt“ des Eintrags, bei Bedarf gewichtet wie bei Karten (gewicht der Frage).

const { ALL_CARDS } = require('../core/cards');
const { eintragVon } = require('./arten');

const KARTE_BY_ID = new Map(ALL_CARDS.map((c) => [c.id, c]));
const VORWISSEN_STIMMEN = 40;
// Bis so viele echte Antworten da sind, steht der Anteil als Schätzung da
const SCHAETZUNG_BIS = 30;

// Die Seltenheitsstufen von Clash Royale. bis = Anteil der häufigeren Nennungen, bis zu dem die Stufe gilt.
const STUFEN = [
  { id: 'common', bis: 0.5, punkte: 10 },
  { id: 'rare', bis: 0.75, punkte: 25 },
  { id: 'epic', bis: 0.9, punkte: 50 },
  { id: 'legendary', bis: 0.97, punkte: 75 },
  { id: 'champion', bis: Infinity, punkte: 100 },
];
const UNGUELTIG = { id: 'invalid', punkte: 0 };
const KEINE = { id: 'none', punkte: 0 };

const stufeFuer = (vorher) => STUFEN.find((s) => vorher < s.bis - 1e-9);

// Gewöhnliche Karten hat jeder ab der ersten Arena, Champions erst spät — wer eine Karte nie besaß, nennt sie seltener
const RARITAET = { Common: 1, Rare: 0.9, Epic: 0.78, Legendary: 0.7, Champion: 0.66 };

/**
 * Geschätzte Bekanntheit einer Karte für eine Frage (größer = bekannter), nie 0.
 * @param {{ rarity: string }} karte
 * @param {object} fakten        cardFacts-Eintrag ({ released, win })
 * @param {{ id: string, gewicht?: Function }} frage  gewicht(karte, fakten): wie typisch die Karte für die Frage ist
 * @param {number|null} nutzung  Nutzung normiert auf die meistgespielte gültige Karte (0..1) oder null ohne Meta-Daten
 */
function bekanntheit(karte, fakten, frage, nutzung) {
  const jahr = Number.isFinite(fakten?.released) ? fakten.released : 2020;
  const alter = 1 / (1 + 0.45 * Math.max(0, jahr - 2016));
  let basis = (nutzung == null ? alter : 0.6 * alter + 0.4 * Math.sqrt(Math.max(0, nutzung))) * (RARITAET[karte?.rarity] ?? 0.8);
  if (frage.gewicht) basis *= Math.max(0.1, frage.gewicht(karte, fakten || {}));
  if (frage.id === 'win' && Number.isFinite(fakten?.win)) basis = 0.6 / fakten.win ** 0.9 + 0.4 * basis;
  return 0.04 + basis;
}

/**
 * Geschätzte Bekanntheit einer Antwort, die keine Karte ist (Eintrag aus arten.js), nie 0.
 * Hoch drei: Bekanntheit von Namen ist stark gebündelt (Mohamed Light kennt jeder, die meisten Weltfinal-Spieler kaum
 * jemand). Ohne diese Schärfe bildeten die vielen Unbekannten mit gleichem Wert eine große Gruppe, die sich eine Stufe
 * teilt — wer einen fast vergessenen Profi nennt, bekäme nur „Selten“ statt Champion.
 */
function bekanntheitEintrag(eintrag, frage) {
  let basis = Number.isFinite(eintrag?.bekannt) ? eintrag.bekannt : 0.3;
  if (frage.gewicht) basis *= Math.max(0.1, frage.gewicht(eintrag || {}));
  return 0.002 + basis ** 3;
}

/**
 * Anteile des Vorwissens je gültiger Antwort (Summe 1).
 * @param {Map<string, number>|null} meta  Nutzung je Karten-ID (Anteil der Decks), null ohne Meta-Daten; nur für Karten
 */
function vorwissen(frage, ids, factsById, meta) {
  const art = frage.art || 'karte';
  const maxNutzung = meta && art === 'karte' ? Math.max(0, ...ids.map((id) => meta.get(id) || 0)) : 0;
  const mitMeta = maxNutzung > 0;
  const roh = art !== 'karte'
    ? ids.map((id) => bekanntheitEintrag(eintragVon(art, id), frage))
    : ids.map((id) => bekanntheit(KARTE_BY_ID.get(id), factsById[id], frage, mitMeta ? (meta.get(id) || 0) / maxNutzung : null));
  const summe = roh.reduce((a, b) => a + b, 0) || 1;
  return new Map(ids.map((id, i) => [id, roh[i] / summe]));
}

/**
 * Rangliste aller gültigen Antworten einer Frage: Anteil, Stufe, Punkte.
 * @param {Map<string, number>} stimmen  echte Nennungen je Karten-ID
 * @returns {{ echt: number, schaetzung: boolean, je: Map<string, { anteil, stufe, punkte }>, liste: Array<{ id, anteil, stufe, punkte }> }}
 *   liste: häufigste zuerst
 */
function rangliste(frage, ids, factsById, stimmen = new Map(), meta = null) {
  const vor = vorwissen(frage, ids, factsById, meta);
  const echt = ids.reduce((a, id) => a + (stimmen.get(id) || 0), 0);
  const zaehl = ids.map((id) => ({ id, n: VORWISSEN_STIMMEN * vor.get(id) + (stimmen.get(id) || 0) }));
  const gesamt = zaehl.reduce((a, z) => a + z.n, 0) || 1;
  zaehl.sort((a, b) => b.n - a.n || a.id.localeCompare(b.id));

  const je = new Map();
  const liste = [];
  let kumuliert = 0;
  let gruppeStart = 0;
  let gruppeN = null;
  for (const z of zaehl) {
    // Gleich häufige Antworten: Stufe ab dem Beginn ihrer Gruppe, sonst entschiede die Sortierung
    if (gruppeN === null || Math.abs(z.n - gruppeN) > 1e-9) { gruppeStart = kumuliert; gruppeN = z.n; }
    const stufe = stufeFuer(gruppeStart / gesamt);
    const eintrag = { id: z.id, anteil: z.n / gesamt, stufe: stufe.id, punkte: stufe.punkte };
    je.set(z.id, eintrag);
    liste.push(eintrag);
    kumuliert += z.n;
  }
  return { echt, schaetzung: echt < SCHAETZUNG_BIS, je, liste };
}

/** Wertung einer einzelnen Antwort gegen eine fertige Rangliste. */
function werte(rang, cardId) {
  if (!cardId) return { stufe: KEINE.id, punkte: KEINE.punkte, anteil: null };
  const e = rang.je.get(cardId);
  if (!e) return { stufe: UNGUELTIG.id, punkte: UNGUELTIG.punkte, anteil: null };
  return { stufe: e.stufe, punkte: e.punkte, anteil: e.anteil };
}

module.exports = { STUFEN, VORWISSEN_STIMMEN, SCHAETZUNG_BIS, bekanntheit, bekanntheitEintrag, vorwissen, rangliste, werte };
