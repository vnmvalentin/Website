// Royallion — Trophäenpfad, Verlauf im Browser, Serie und Text zum Teilen (Seite: clash/Royallion.jsx, Adresse /royallion).
//
// Der Pfad: Jede Antwort bringt so viele Trophäen, wie sie Punkte hat (gewöhnlich 10 … Champion 100), über die fünf
// Fragen des Tages zusammen also 0–500. Auf diesem Weg stehen die ersten 24 Arenen der Trophäenstraße
// (Goblin Stadium … Legendary Arena) gleichmäßig verteilt — fünf Champion-Antworten reichen bis ganz oben.
// Der Stand des Tages liegt am Server (/api/clash/royallion); hier merkt sich der Browser nur seine Spieler-ID, die
// Tage für die Serie und das Ergebnis fürs Teilen.
//
// Rein und ohne Bilder (in Node testbar); Speicher und Datum lassen sich hereinreichen.
import { prevDay } from '../dailyRound.js';
import { STUFEN_EMOJI } from './stufen.js';

export const MAX_TROPHAEEN = 500;
export const FRAGEN_JE_TAG = 5;
export const ARENA_ZAHL = 24;
/** Ab wie vielen Trophäen Arena i erreicht ist (0, 20, 45 … 500): gleichmäßig verteilt, auf 5 gerundet. */
export const ARENA_STUFEN = Array.from({ length: ARENA_ZAHL },
  (_, i) => Math.round((i * MAX_TROPHAEEN) / (ARENA_ZAHL - 1) / 5) * 5);

/** Index der höchsten erreichten Arena (0 = Goblin Stadium). */
export function arenaIndex(trophaeen) {
  const n = Math.max(0, Number(trophaeen) || 0);
  let i = 0;
  while (i + 1 < ARENA_STUFEN.length && ARENA_STUFEN[i + 1] <= n) i += 1;
  return i;
}

/** Auf welcher Seite der Straße Arena i steht: -1 links (Goblin Stadium), 1 rechts, dann immer im Wechsel. */
export const arenaSeite = (i) => (i % 2 === 0 ? -1 : 1);

/**
 * Seitlicher Versatz der gewundenen Straße bei p Trophäen (Szene: TrophyRoad.jsx), a = größter Ausschlag in px.
 * An jeder Arena schwingt die Straße ganz zu ihr hin, dazwischen ein weicher Bogen (halbe Kosinuswelle) — so führt der
 * Weg an jeder Arena vorbei, und die Arenen haben auf der anderen Seite Platz. Unter 0 und über 500 läuft sie gerade.
 */
export function strassenX(p, a) {
  const n = ARENA_STUFEN.length;
  if (!(p > ARENA_STUFEN[0])) return arenaSeite(0) * a;
  if (p >= ARENA_STUFEN[n - 1]) return arenaSeite(n - 1) * a;
  let i = 0;
  while (ARENA_STUFEN[i + 1] <= p) i += 1;
  const k = (p - ARENA_STUFEN[i]) / (ARENA_STUFEN[i + 1] - ARENA_STUFEN[i]);
  const von = arenaSeite(i) * a;
  const bis = arenaSeite(i + 1) * a;
  return von + ((bis - von) * (1 - Math.cos(Math.PI * k))) / 2;
}

/** Wie lange das Klettern dauert: seltene Antworten klettern länger (bis 2 s), 0 Punkte gar nicht. */
export const kletterMs = (punkte) => (punkte > 0 ? 700 + Math.min(100, punkte) * 13 : 0);

const SPEICHER = 'crq_royallion_v1';
const KEEP_DAYS = 400;
const ID_RE = /^[a-z0-9-]{8,40}$/i;

function lies(storage) {
  try {
    const raw = storage?.getItem(SPEICHER);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function schreib(storage, v) {
  try { storage?.setItem(SPEICHER, JSON.stringify(v)); } catch { /* privater Modus: nur für jetzt */ }
}

function neueId() {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

/** Zufällige Spieler-ID dieses Browsers (für Gäste; mit Twitch-Login zählt am Server das Konto). */
export function spielerId(storage = globalThis.localStorage) {
  const v = lies(storage);
  if (ID_RE.test(String(v.id || ''))) return v.id;
  const id = neueId();
  schreib(storage, { ...v, id });
  return id;
}

/** Alle gemerkten Tage: { 'JJJJ-MM-TT': { stufen: [...], gesamt, fertig } } */
export function tage(storage = globalThis.localStorage) {
  const t = lies(storage).tage;
  return t && typeof t === 'object' ? t : {};
}

/**
 * Stand eines Tages vom Server übernehmen (nach dem Laden und nach jeder Antwort).
 * @param {{ tag: string, antworten: {stufe: string, punkte: number}[], gesamt: number, fertig: boolean }} stand
 */
export function merkeTag(stand, storage = globalThis.localStorage) {
  if (!stand?.tag || !Array.isArray(stand.antworten)) return tage(storage);
  const v = lies(storage);
  const alle = { ...(v.tage && typeof v.tage === 'object' ? v.tage : {}) };
  alle[stand.tag] = {
    stufen: stand.antworten.map((a) => a.stufe),
    gesamt: Number(stand.gesamt) || 0,
    fertig: !!stand.fertig,
  };
  const keep = Object.keys(alle).sort().slice(-KEEP_DAYS);
  const gekuerzt = Object.fromEntries(keep.map((d) => [d, alle[d]]));
  schreib(storage, { ...v, tage: gekuerzt });
  return gekuerzt;
}

/**
 * Serie: Tage in Folge mit fertiger Runde. Ist heute noch nicht fertig, zählt die Serie bis gestern weiter (sie reißt
 * erst, wenn ein ganzer Tag fehlt). beste = längste Serie im Verlauf.
 */
export function serieVon(alle, heute) {
  const fertig = (d) => !!alle?.[d]?.fertig;
  let aktuell = 0;
  let d = fertig(heute) ? heute : prevDay(heute);
  while (fertig(d)) { aktuell += 1; d = prevDay(d); }
  let beste = 0;
  let lauf = 0;
  let vorher = null;
  for (const tag of Object.keys(alle || {}).sort()) {
    lauf = fertig(tag) ? (vorher && fertig(vorher) && prevDay(tag) === vorher ? lauf + 1 : 1) : 0;
    beste = Math.max(beste, lauf);
    vorher = tag;
  }
  return { aktuell, beste: Math.max(beste, aktuell) };
}

/**
 * Text zum Teilen (Discord, WhatsApp …): Datum, ein Zeichen je Antwort, Trophäen, erreichte Arena, Serie, Link.
 * @param {{ tag: string, stufen: string[], gesamt: number, arena: string, serie: number, lang: 'de'|'en', url: string }} o
 */
export function teilText({ tag, stufen, gesamt, arena, serie, lang, url }) {
  const [y, m, d] = String(tag).split('-');
  const datum = lang === 'en' ? `${y}-${m}-${d}` : `${d}.${m}.${y}`;
  const zeichen = Array.from({ length: FRAGEN_JE_TAG }, (_, i) => STUFEN_EMOJI[stufen?.[i]] || '⬜').join('');
  const serieText = serie > 1 ? ` · ${lang === 'en' ? `${serie}-day streak` : `${serie} Tage in Folge`}` : '';
  return [
    `Royallion ${datum}`,
    zeichen,
    `🏆 ${gesamt}/${MAX_TROPHAEEN}${arena ? ` · ${arena}` : ''}${serieText}`,
    url,
  ].join('\n');
}
