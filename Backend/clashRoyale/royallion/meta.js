// Royallion — wie oft die Top-Spieler eine Karte spielen (Meta-Sammler der Stats-Seiten, clashRoyale/scout/). Teil des
// Vorwissens, solange zu einer Frage noch wenige echte Antworten da sind (seltenheit.js).
//
// Erst beim ersten Bedarf geladen (der Scout-Speicher öffnet eine Datenbank) und eine Stunde gemerkt. Fehlt die Quelle
// oder ist sie kaputt, rechnet die Seltenheit ohne Meta — das Spiel läuft trotzdem.

const { cardIdByOfficialName } = require('../core/cards');

const MERKEN_MS = 60 * 60 * 1000;

let quelle = () => require('../scout/scoutStore').getValue('meta')?.value || null;
let gemerkt = null; // { zeit, wert }

/** Nutzung je Karten-ID (Anteil der Decks) oder null ohne Meta-Daten. */
function metaNutzung(jetzt = Date.now()) {
  if (gemerkt && jetzt - gemerkt.zeit < MERKEN_MS) return gemerkt.wert;
  let wert = null;
  try {
    const meta = quelle();
    if (Array.isArray(meta?.cards) && meta.cards.length) {
      wert = new Map();
      for (const c of meta.cards) {
        const id = cardIdByOfficialName(c?.name);
        const n = Number(c?.usage);
        if (id && Number.isFinite(n) && n > 0) wert.set(id, n);
      }
      if (!wert.size) wert = null;
    }
  } catch (err) {
    console.error('[royallion] Meta-Daten nicht lesbar:', err.message);
    wert = null;
  }
  gemerkt = { zeit: jetzt, wert };
  return wert;
}

/** Nur für Tests und Prüfstände: andere Quelle einsetzen (vergisst den gemerkten Stand). */
function _setMetaQuelle(fn) {
  quelle = fn;
  gemerkt = null;
}

module.exports = { metaNutzung, _setMetaQuelle };
