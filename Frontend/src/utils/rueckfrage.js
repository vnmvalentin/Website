// utils/rueckfrage.js — eigene Rückfragen und Hinweise statt der grauen Browser-Fenster (window.confirm / window.alert).
// Seit 20.11.2026 auf der Website und in den Streamer-Werkzeugen; gezeigt werden beide von components/Rueckfragen.jsx,
// das einmal in App.jsx hängt und damit auf jeder Seite da ist.
//
//   if (!(await bestaetige({ text: "Wirklich löschen?", gefaehrlich: true }))) return;
//   melde("Nicht gespeichert, der Server antwortet gerade nicht.", "fehler");
//
// Kein React-Zustand, sondern ein kleiner Speicher mit Abonnenten (wie utils/schnellsuche.js): Aufrufe kommen aus
// gewöhnlichen Funktionen (Klick-Behandlung, catch-Zweige) und brauchen keinen Hook.

let stand = { frage: null, hinweise: [] };
const hoerer = new Set();
const sende = () => { for (const h of hoerer) h(); };
let naechsteId = 1;

/** Für useSyncExternalStore in Rueckfragen.jsx */
export const abonniere = (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); };
export const liesStand = () => stand;

/**
 * Rückfrage im eigenen Fenster. Antwortet mit true (bestätigt) oder false (abgebrochen, Escape, Klick daneben).
 * Steht schon eine Frage offen, gilt sie als abgebrochen — zwei Fenster übereinander würden verwirren.
 * @param {string|{ text: string, titel?: string, ja?: string, nein?: string, gefaehrlich?: boolean, wort?: string }} frage
 *        gefaehrlich: der Bestätigen-Knopf ist rot (Löschen, Zurücksetzen, Trennen, Verwerfen)
 *        wort: Bestätigen geht erst, wenn genau dieses Wort eingetippt ist (für besonders folgenreiche Aktionen)
 * @returns {Promise<boolean>}
 */
export function bestaetige(frage) {
  const f = typeof frage === "string" ? { text: frage } : frage;
  stand.frage?.antworte(false);
  const id = naechsteId++;
  return new Promise((resolve) => {
    const antworte = (ja) => {
      if (stand.frage?.id !== id) return;
      stand = { ...stand, frage: null };
      sende();
      resolve(Boolean(ja));
    };
    stand = { ...stand, frage: { ...f, id, antworte } };
    sende();
  });
}

/**
 * Hinweis unten am Rand, verschwindet von selbst. Höchstens drei stehen gleichzeitig da.
 * @param {string} text
 * @param {"fehler"|"ok"|"info"} [art]
 * @param {{ dauerMs?: number }} [opt]
 */
export function melde(text, art = "info", { dauerMs = 5000 } = {}) {
  const id = naechsteId++;
  stand = { ...stand, hinweise: [...stand.hinweise.slice(-2), { id, text: String(text || ""), art }] };
  sende();
  setTimeout(() => schliesseHinweis(id), dauerMs);
  return id;
}

export function schliesseHinweis(id) {
  if (!stand.hinweise.some((h) => h.id === id)) return;
  stand = { ...stand, hinweise: stand.hinweise.filter((h) => h.id !== id) };
  sende();
}
