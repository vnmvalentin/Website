// Royallion — Speicher des Tagesspiels (Backend/data/cr_royallion.db).
//
//   royallion_stimmen    je Frage und Karte die Zahl der Nennungen — daraus kommt die Seltenheit (seltenheit.js).
//                        Gezählt werden nur gültige Antworten, jede erst NACH ihrer eigenen Wertung.
//   royallion_antworten  je Tag, Spieler und Fragennummer die Antwort samt Wertung. Daraus kommen der eigene Stand beim
//                        Neuladen und die Bestenliste. Jede Fragennummer zählt einmal: wer sie nochmal schickt, bekommt
//                        die gespeicherte Wertung zurück, und die Stimme zählt nicht doppelt.
//
// Spieler: "tw:<Twitch-ID>" mit Login (nur sie stehen in der Bestenliste), sonst "gast:<Zufalls-ID aus dem Browser>".
// Die Datenbank öffnet erst beim ersten Zugriff. Pfad per CR_ROYALLION_DB umbiegbar (Tests und Prüfstände — nie gegen
// Backend/data testen); ":memory:" geht auch.

const Database = require('better-sqlite3');
const { dataPath } = require('../../lib/dataDir');

const KEEP_DAYS = 400;
const FRAGEN_JE_TAG = 5;

let db = null;
let stmts = null;

function open() {
  if (db) return db;
  db = new Database(process.env.CR_ROYALLION_DB || dataPath('cr_royallion.db'));
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS royallion_stimmen (
      frage TEXT NOT NULL,
      karte TEXT NOT NULL,
      n INTEGER NOT NULL,
      PRIMARY KEY (frage, karte)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS royallion_antworten (
      tag TEXT NOT NULL,
      spieler TEXT NOT NULL,
      nr INTEGER NOT NULL,
      frage TEXT NOT NULL,
      karte TEXT,
      stufe TEXT NOT NULL,
      punkte INTEGER NOT NULL,
      anteil REAL,
      name TEXT,
      zeit INTEGER NOT NULL,
      PRIMARY KEY (tag, spieler, nr)
    ) WITHOUT ROWID;
  `);
  stmts = {
    stimmen: db.prepare('SELECT karte, n FROM royallion_stimmen WHERE frage = ?'),
    plus: db.prepare(`INSERT INTO royallion_stimmen (frage, karte, n) VALUES (?, ?, 1)
      ON CONFLICT(frage, karte) DO UPDATE SET n = n + 1`),
    antworten: db.prepare('SELECT nr, frage, karte, stufe, punkte, anteil FROM royallion_antworten WHERE tag = ? AND spieler = ? ORDER BY nr'),
    neu: db.prepare(`INSERT OR IGNORE INTO royallion_antworten (tag, spieler, nr, frage, karte, stufe, punkte, anteil, name, zeit)
      VALUES (@tag, @spieler, @nr, @frage, @karte, @stufe, @punkte, @anteil, @name, @zeit)`),
    // Alle Antworten mit Login an einem Tag — zur Bestenliste fasst bestenliste() sie zusammen (die Stufen in der
    // Reihenfolge der Fragen; GROUP_CONCAT verspricht keine Reihenfolge)
    liste: db.prepare(`SELECT spieler, nr, stufe, punkte, name, zeit FROM royallion_antworten
      WHERE tag = ? AND spieler LIKE 'tw:%' ORDER BY spieler, nr`),
    prune: db.prepare('DELETE FROM royallion_antworten WHERE tag < ?'),
    minus: db.prepare('UPDATE royallion_stimmen SET n = n - 1 WHERE frage = ? AND karte = ? AND n > 0'),
    leer: db.prepare('DELETE FROM royallion_stimmen WHERE frage = ? AND karte = ? AND n <= 0'),
    vergiss: db.prepare('DELETE FROM royallion_antworten WHERE tag = ? AND spieler = ?'),
  };
  return db;
}

/** Nennungen je Karte für eine Frage. Fällt der Speicher aus, gibt es eben nur das Vorwissen. */
function stimmenFuer(frageId) {
  try {
    open();
    return new Map(stmts.stimmen.all(frageId).map((r) => [r.karte, r.n]));
  } catch (err) {
    console.error('[royallion] Stimmen lesen fehlgeschlagen:', err.message);
    return new Map();
  }
}

/** Bisherige Antworten eines Spielers an einem Tag, nach Fragennummer. */
function antworten(tag, spieler) {
  open();
  return stmts.antworten.all(tag, spieler);
}

/**
 * Eine gewertete Antwort ablegen; bei gültiger Karte zählt sie danach als Stimme. Gibt false zurück, wenn diese
 * Fragennummer schon beantwortet war (dann ändert sich nichts).
 */
function speichere({ tag, spieler, nr, frage, karte, stufe, punkte, anteil, name = null, zeit = Date.now(), zaehlen }) {
  open();
  return db.transaction(() => {
    const neu = stmts.neu.run({ tag, spieler, nr, frage, karte: karte || null, stufe, punkte, anteil: anteil ?? null, name, zeit }).changes > 0;
    if (neu && zaehlen && karte) stmts.plus.run(frage, karte);
    return neu;
  })();
}

/**
 * Bestenliste eines Tages: nur fertige Runden (alle fünf Fragen) mit Login; mehr Punkte zuerst, bei Gleichstand wer
 * früher fertig war. → { spieler, top: [{ rang, name, punkte, stufen }], eintrag(spielerId) }
 */
function bestenliste(tag, limit = 50) {
  open();
  const je = new Map();
  for (const r of stmts.liste.all(tag)) {
    const e = je.get(r.spieler) || { spieler: r.spieler, name: null, punkte: 0, fertig: 0, stufen: [] };
    e.name = r.name || e.name;
    e.punkte += r.punkte;
    e.fertig = Math.max(e.fertig, r.zeit);
    e.stufen.push(r.stufe);
    je.set(r.spieler, e);
  }
  const alle = [...je.values()]
    .filter((e) => e.stufen.length === FRAGEN_JE_TAG)
    .sort((a, b) => b.punkte - a.punkte || a.fertig - b.fertig)
    .map((e, i) => ({ rang: i + 1, spieler: e.spieler, name: e.name || '?', punkte: e.punkte, stufen: e.stufen }));
  const ohneId = ({ spieler, ...rest }) => rest; // eslint-disable-line no-unused-vars
  return {
    spieler: alle.length,
    top: alle.slice(0, limit).map(ohneId),
    eintrag: (id) => { const e = alle.find((x) => x.spieler === id); return e ? ohneId(e) : null; },
  };
}

/**
 * Die Runde eines Spielers an einem Tag zurücknehmen (nur für den Betreiber zum Testen, routes.js: /neu): Antworten
 * löschen und ihre Stimmen wieder abziehen — sonst zählte jede Testrunde in die Seltenheit aller anderen.
 * Gibt die Zahl der gelöschten Antworten zurück.
 */
function vergiss(tag, spieler) {
  open();
  return db.transaction(() => {
    for (const a of stmts.antworten.all(tag, spieler)) {
      if (!a.karte || a.stufe === 'invalid' || a.stufe === 'none') continue;
      stmts.minus.run(a.frage, a.karte);
      stmts.leer.run(a.frage, a.karte);
    }
    return stmts.vergiss.run(tag, spieler).changes;
  })();
}

/** Antworten vor diesem Tag löschen (Stimmen bleiben — sie sind das Gedächtnis der Seltenheit). */
function prune(vorTag) {
  open();
  return stmts.prune.run(vorTag).changes;
}

/** Nur für Tests: Verbindung schließen. */
function close() {
  if (db) db.close();
  db = null;
  stmts = null;
}

module.exports = { KEEP_DAYS, stimmenFuer, antworten, speichere, vergiss, bestenliste, prune, close };
