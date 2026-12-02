// partykeller/wertungen.js — DJ-Wertungen über den Abend hinaus: je Konto die Summe der Sterne, die Zahl der Stimmen
// und der Auftritte (seit 26.11.2026). Im Saal steht weiter die Wertung des laufenden Auftritts; endet er (das Pult
// geht an jemand anderen oder wird frei), kommen seine Stimmen hier dazu — einmal, als Summe.
//
// Gemerkt wird nur für Leute mit Konto (Twitch, Discord oder Gast-Konto) und nur das Ergebnis: Wer wie gestimmt hat,
// steht nirgends. Speicher: Backend/data/partykeller.db (better-sqlite3). PK_DB biegt den Pfad für Prüfstände und
// Tests um — nie gegen die echte Datei testen.
const path = require("path");
const fs = require("fs");

/** @param {{ datei?: string }} [o] datei: Pfad der Datenbank (":memory:" für Tests) */
function createWertungen({ datei = process.env.PK_DB || path.join(__dirname, "..", "data", "partykeller.db") } = {}) {
  const Database = require("better-sqlite3");
  if (datei !== ":memory:") {
    const ordner = path.dirname(datei);
    if (!fs.existsSync(ordner)) fs.mkdirSync(ordner, { recursive: true });
  }
  const db = new Database(datei);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS dj_wertung (
      konto_id TEXT PRIMARY KEY,
      summe INTEGER NOT NULL DEFAULT 0,
      stimmen INTEGER NOT NULL DEFAULT 0,
      auftritte INTEGER NOT NULL DEFAULT 0,
      zuletzt INTEGER NOT NULL DEFAULT 0
    ) WITHOUT ROWID;
  `);
  const stmt = {
    lies: db.prepare("SELECT summe, stimmen, auftritte FROM dj_wertung WHERE konto_id = ?"),
    merke: db.prepare(
      `INSERT INTO dj_wertung (konto_id, summe, stimmen, auftritte, zuletzt) VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(konto_id) DO UPDATE SET summe = summe + excluded.summe, stimmen = stimmen + excluded.stimmen,
         auftritte = auftritte + 1, zuletzt = excluded.zuletzt`
    ),
  };
  return {
    /** Ein Auftritt ist zu Ende: seine Stimmen dazuzählen (summe = Summe der Sterne, stimmen = Zahl der Stimmen). */
    merke(kontoId, summe, stimmen, jetzt = Date.now()) {
      const s = Math.floor(Number(summe));
      const n = Math.floor(Number(stimmen));
      if (!kontoId || !(n > 0) || !(s >= n) || s > n * 5) return false;
      stmt.merke.run(String(kontoId), s, n, jetzt);
      return true;
    },
    /** → { schnitt (eine Nachkommastelle), stimmen, auftritte } oder null (noch nie bewertet) */
    lies(kontoId) {
      const z = kontoId ? stmt.lies.get(String(kontoId)) : null;
      if (!z || !z.stimmen) return null;
      return { schnitt: Math.round((z.summe / z.stimmen) * 10) / 10, stimmen: z.stimmen, auftritte: z.auftritte };
    },
  };
}

module.exports = { createWertungen };
