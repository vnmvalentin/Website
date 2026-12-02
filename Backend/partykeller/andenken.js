// partykeller/andenken.js — Andenken an Einsätze je Konto (Runde 53, 29.11.2026; GEHEIMNIS — nie ins Update-Log): Wer
// im Saal einen Einsatz der Feuerwehr, des Krankenwagens oder der Polizei erlebt, bekommt das passende Kopfstück
// (keller.js TEILE_ANDENKEN) für immer. Kaufen kann man es nicht; deshalb steht es nicht im Laden, sondern hier.
//
// Gemerkt wird nur für Leute mit Konto (Twitch, Discord oder Gast-Konto). Speicher: dieselbe Datei wie die
// DJ-Wertungen (Backend/data/partykeller.db, better-sqlite3); PK_DB biegt den Pfad für Prüfstände und Tests um — nie
// gegen die echte Datei testen.
const path = require("path");
const fs = require("fs");

const ARTEN = new Set(["feuerwehr", "sanitaeter", "polizei"]);

/** @param {{ datei?: string }} [o] datei: Pfad der Datenbank (":memory:" für Tests) */
function createAndenken({ datei = process.env.PK_DB || path.join(__dirname, "..", "data", "partykeller.db") } = {}) {
  const Database = require("better-sqlite3");
  if (datei !== ":memory:") {
    const ordner = path.dirname(datei);
    if (!fs.existsSync(ordner)) fs.mkdirSync(ordner, { recursive: true });
  }
  const db = new Database(datei);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS andenken (
      konto_id TEXT NOT NULL,
      art TEXT NOT NULL,
      seit INTEGER NOT NULL,
      PRIMARY KEY (konto_id, art)
    ) WITHOUT ROWID;
  `);
  const stmt = {
    lies: db.prepare("SELECT art FROM andenken WHERE konto_id = ? ORDER BY seit"),
    gib: db.prepare("INSERT OR IGNORE INTO andenken (konto_id, art, seit) VALUES (?, ?, ?)"),
  };
  return {
    /** → Liste der Andenken eines Kontos ("feuerwehr" …), leer ohne Konto */
    lies(kontoId) {
      if (!kontoId) return [];
      return stmt.lies.all(String(kontoId)).map((z) => z.art).filter((a) => ARTEN.has(a));
    },
    /** Andenken vergeben → true, wenn es neu ist */
    gib(kontoId, art, jetzt = Date.now()) {
      if (!kontoId || !ARTEN.has(art)) return false;
      return stmt.gib.run(String(kontoId), art, jetzt).changes > 0;
    },
  };
}

module.exports = { createAndenken };
