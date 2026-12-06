// partykeller/geschenke.js — Geschenke vom Betreiber (Runde 69, 3.12.2026; Nutzer: „Ich kann als Admin bestimmten Leuten
// ein ganz spezielles Item/Cosmetic geben, was es so sonst gar nicht zu kriegen gibt … muss extrem cool und einzigartig
// sein + auffallen“). Drei Stücke auf dem eigenen Platz „geschenk“ (keller.js TEILE.geschenk, Frontend teile.js
// GESCHENKE — gleich halten, der Test vergleicht). Es gibt sie nicht im Laden, nicht im VIP-Pass und nicht als
// Treue-Stück: nur, wenn der Betreiber sie im Saal jemandem schenkt (keller.js admin, art „geschenk“).
//
// Gemerkt wird je Konto (Twitch, Discord oder Gast-Konto), wie die Andenken (andenken.js); ohne Konto gilt ein
// Geschenk nur für den Abend. Speicher: dieselbe Datei wie DJ-Wertungen und Andenken (Backend/data/partykeller.db,
// better-sqlite3); PK_DB biegt den Pfad für Prüfstände und Tests um — nie gegen die echte Datei testen.
const path = require("path");
const fs = require("fs");

/** Nummer am Platz „geschenk“ → Schlüssel (Reihenfolge nie ändern, neue hinten anhängen). */
const GESCHENKE = Object.freeze({ 1: "sternenmantel", 2: "planetenring", 3: "schallplatte" });
/** Namen für Meldungen im Saal (Frontend teile.js TEILE.geschenk — gleich halten). */
const GESCHENK_NAMEN = Object.freeze({ sternenmantel: "Sternenmantel", planetenring: "Planetenring", schallplatte: "Goldene Schallplatte" });
/** Mit Artikel im Akkusativ („hat dir den Sternenmantel wieder abgenommen“) */
const GESCHENK_AKK = Object.freeze({ sternenmantel: "den Sternenmantel", planetenring: "den Planetenring", schallplatte: "die Goldene Schallplatte" });
const ARTEN = new Set(Object.values(GESCHENKE));

/** @param {{ datei?: string }} [o] datei: Pfad der Datenbank (":memory:" für Tests) */
function createGeschenke({ datei = process.env.PK_DB || path.join(__dirname, "..", "data", "partykeller.db") } = {}) {
  const Database = require("better-sqlite3");
  if (datei !== ":memory:") {
    const ordner = path.dirname(datei);
    if (!fs.existsSync(ordner)) fs.mkdirSync(ordner, { recursive: true });
  }
  const db = new Database(datei);
  db.pragma("journal_mode = WAL");
  // von: Konto des Betreibers, der es geschenkt hat (nur zum Nachsehen, falls einmal gefragt wird, woher es kommt)
  db.exec(`
    CREATE TABLE IF NOT EXISTS geschenke (
      konto_id TEXT NOT NULL,
      art TEXT NOT NULL,
      seit INTEGER NOT NULL,
      von TEXT,
      PRIMARY KEY (konto_id, art)
    ) WITHOUT ROWID;
  `);
  const stmt = {
    lies: db.prepare("SELECT art FROM geschenke WHERE konto_id = ? ORDER BY seit"),
    gib: db.prepare("INSERT OR IGNORE INTO geschenke (konto_id, art, seit, von) VALUES (?, ?, ?, ?)"),
    nimm: db.prepare("DELETE FROM geschenke WHERE konto_id = ? AND art = ?"),
  };
  return {
    /** → Liste der Geschenke eines Kontos ("sternenmantel" …), leer ohne Konto */
    lies(kontoId) {
      if (!kontoId) return [];
      return stmt.lies.all(String(kontoId)).map((z) => z.art).filter((a) => ARTEN.has(a));
    },
    /** Geschenk ans Konto → true, wenn es neu ist */
    gib(kontoId, art, von = null, jetzt = Date.now()) {
      if (!kontoId || !ARTEN.has(art)) return false;
      return stmt.gib.run(String(kontoId), art, jetzt, von ? String(von) : null).changes > 0;
    },
    /** Geschenk zurücknehmen → true, wenn es da war */
    nimm(kontoId, art) {
      if (!kontoId || !ARTEN.has(art)) return false;
      return stmt.nimm.run(String(kontoId), art).changes > 0;
    },
  };
}

module.exports = { GESCHENKE, GESCHENK_NAMEN, GESCHENK_AKK, GESCHENK_ARTEN: ARTEN, createGeschenke };
