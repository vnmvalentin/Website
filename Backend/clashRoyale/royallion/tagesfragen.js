// Royallion — die fünf Fragen eines Tages, gleich für alle. „Tag“ ist der Kalendertag in Berlin wie bei den anderen
// Tagesspielen (daily/dailyRoutes.js).
//
// Damit sich Fragen nicht nach ein paar Tagen wiederholen, wird die Fragenliste in Blöcken verteilt: Ein Block reicht für
// so viele Tage, wie die Liste ganze Fünfergruppen hergibt (40 Fragen → 8 Tage), und innerhalb eines Blocks kommt keine
// Frage zweimal. Nur an der Grenze zweier Blöcke kann eine Frage an zwei Tagen hintereinander fallen.
//
// Verwandte Fragen nie am selben Tag (Nutzer-Rückmeldung Dez. 2026): „genau 2 Elixier“ und „höchstens 3 Elixier“ an
// einem Tag hieße zweimal dieselbe seltene Karte. Verwandt sind zwei Fragen, wenn sie ein Thema teilen (themen in
// fragen.js) oder ihre gültigen Antworten sich zu sehr gleichen (Jaccard-Ähnlichkeit ab AEHNLICH: „Nahkampf“ und „trifft
// keine Luft“ teilen zwei Drittel ihrer Karten). Die Verteilung ist eine gemischte Reihenfolge, aus der jede Frage auf
// den leersten Tag ohne Verwandte kommt; geht das nicht auf, wird mit dem nächsten Startwert neu gemischt.
//
// Fragen jenseits der Karten (Arenen, Turnierorte, Creator — art in fragen.js) werden zuerst verteilt, je eine auf die
// leersten Tage: So hat möglichst jeder Tag mindestens eine, statt dass sie sich an manchen Tagen häufen und an anderen
// fehlen (Rückmeldung Dez. 2026: „komplett um CR“).
//
// Achtung beim Ergänzen von Fragen (fragen.js): Die Verteilung hängt an der Liste. Kommt eine Frage dazu, ändern sich
// die Fragen ab dem Tag, an dem der neue Stand läuft — auch der laufende Tag. Gespeicherte Antworten tragen deshalb die
// ID ihrer Frage (speicher.js), nicht nur die Nummer.

const { spielbareFragen, gueltigeIds } = require('./fragen');

const FRAGEN_JE_TAG = 5;
const START = Date.UTC(2026, 0, 1);
const AEHNLICH = 0.3;
const VERSUCHE = 400;

function tagNummer(tag) {
  const [y, m, d] = String(tag).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - START) / 86400000);
}

/** Kleiner Zufallsgenerator mit Startwert aus einem Text (mulberry32 über einen FNV-Hash) — gleich auf jedem Server. */
function zufall(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mische(liste, text) {
  const out = [...liste];
  const r = zufall(text);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Je Frage die Menge der verwandten Fragen (gleiches Thema oder zu ähnliche Antworten). Ähnlichkeit nur innerhalb einer
 * Antwortart (art in fragen.js) — eine Arena und eine Karte können nie dieselbe Antwort sein, auch wenn die IDs gleich
 * aussähen.
 */
function verwandtschaft(fragen) {
  const mengen = new Map(fragen.map((f) => [f.id, new Set(gueltigeIds(f))]));
  const v = new Map(fragen.map((f) => [f.id, new Set()]));
  for (let i = 0; i < fragen.length; i++) {
    for (let j = i + 1; j < fragen.length; j++) {
      const a = fragen[i];
      const b = fragen[j];
      const A = mengen.get(a.id);
      const B = mengen.get(b.id);
      let schnitt = 0;
      if ((a.art || 'karte') === (b.art || 'karte')) for (const x of A) if (B.has(x)) schnitt += 1;
      const jaccard = schnitt / (A.size + B.size - schnitt || 1);
      const thema = (a.themen || []).some((t) => (b.themen || []).includes(t));
      if (thema || jaccard >= AEHNLICH) { v.get(a.id).add(b.id); v.get(b.id).add(a.id); }
    }
  }
  return v;
}

let stand = null; // { ids, verwandt, bloecke: Map } — einmal je Fragenliste
function grundlage() {
  const fragen = spielbareFragen();
  const ids = fragen.map((f) => f.id).sort();
  const schluessel = ids.join(',');
  if (!stand || stand.schluessel !== schluessel) {
    const andere = new Set(fragen.filter((f) => (f.art || 'karte') !== 'karte').map((f) => f.id));
    stand = { schluessel, ids, andere, verwandt: verwandtschaft(fragen), bloecke: new Map() };
  }
  return stand;
}

/** Die Tage eines Blocks: Liste von Tagen mit je FRAGEN_JE_TAG Fragen-IDs, keine Verwandten an einem Tag. */
function planeBlock(block) {
  const g = grundlage();
  if (g.bloecke.has(block)) return g.bloecke.get(block);
  const tageJeBlock = Math.max(1, Math.floor(g.ids.length / FRAGEN_JE_TAG));
  let plan = null;
  for (let versuch = 0; versuch < VERSUCHE && !plan; versuch++) {
    const tage = Array.from({ length: tageJeBlock }, () => []);
    const reihe = mische(g.ids, `royallion|${block}|${versuch}`);
    for (const id of [...reihe.filter((x) => g.andere.has(x)), ...reihe.filter((x) => !g.andere.has(x))]) {
      let ziel = -1;
      for (let i = 0; i < tage.length; i++) {
        if (tage[i].length >= FRAGEN_JE_TAG || tage[i].some((x) => g.verwandt.get(id).has(x))) continue;
        if (ziel < 0 || tage[i].length < tage[ziel].length) ziel = i;
      }
      if (ziel >= 0) tage[ziel].push(id); // übrige Fragen setzen in diesem Block aus
    }
    if (tage.every((t) => t.length === FRAGEN_JE_TAG)) plan = tage;
  }
  // Rückfall (nur denkbar, wenn die Fragenliste eines Tages kaum Unverwandte hergibt): einfach der Reihe nach
  if (!plan) {
    const m = mische(g.ids, `royallion|${block}`);
    plan = Array.from({ length: tageJeBlock }, (_, i) => m.slice(i * FRAGEN_JE_TAG, (i + 1) * FRAGEN_JE_TAG));
  }
  g.bloecke.set(block, plan);
  if (g.bloecke.size > 64) g.bloecke.delete(g.bloecke.keys().next().value);
  return plan;
}

/** IDs der fünf Fragen eines Tages („JJJJ-MM-TT“), in der Reihenfolge, in der sie gestellt werden. */
function fragenFuerTag(tag) {
  const g = grundlage();
  const tageJeBlock = Math.max(1, Math.floor(g.ids.length / FRAGEN_JE_TAG));
  const n = tagNummer(tag);
  const block = Math.floor(n / tageJeBlock);
  const platz = ((n % tageJeBlock) + tageJeBlock) % tageJeBlock;
  // Reihenfolge am Tag gemischt (fest je Datum): Die Verteilung setzt Nicht-Karten-Fragen zuerst, sie stünden sonst
  // immer auf Platz 1
  return mische(planeBlock(block)[platz], `royallion|${tag}|reihe`);
}

/** Sind zwei Fragen verwandt (dürfen nicht an denselben Tag)? Für Tests. */
const verwandt = (a, b) => grundlage().verwandt.get(a)?.has(b) || false;

module.exports = { FRAGEN_JE_TAG, AEHNLICH, fragenFuerTag, tagNummer, verwandt };
