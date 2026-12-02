// sceneStore.js — 3D-Stream-Szenen (Stream Starting / Ending / BRB): Steuerpult.
//
// Eine Tabelle in Gebrauch:
//   • scene_controls — je Streamer: Overlay-Key (steckt im OBS-Link), Einstellungen des
//     Steuerpults und der zuletzt ausgelöste Befehl (Drop, Fläche räumen …). Die OBS-Quelle
//     fragt das alle ~1,5 s ab; ein Befehl gilt einmal (Zähler `command_seq`).
// Die Tabelle avatar_looks (selbst gebaute Tanzfiguren der Zuschauer, bis 2.12.2026) bleibt liegen, wird aber nicht
// mehr gelesen oder geschrieben: Seitdem zeigen alle Szenen Blobs mit dem Aussehen aus dem Konto (kontoStore).
//
// Keine Zugangsdaten in dieser DB; sie liegt trotzdem nicht im Repo (data/ ist ausgenommen),
// damit ein Deploy nie die echten Looks mit Testdaten überschreibt. STREAM_SCENES_DB lenkt die
// Datei für Prüfstände um.
const Database = require('better-sqlite3');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { dataPath } = require('../../lib/dataDir');

const dbFile = process.env.STREAM_SCENES_DB || dataPath('stream_scenes.db');
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
const db = new Database(dbFile);
db.pragma('journal_mode = WAL');

db.exec(`CREATE TABLE IF NOT EXISTS scene_controls (
    user_id TEXT PRIMARY KEY,
    overlay_key TEXT UNIQUE NOT NULL,
    twitch_login TEXT NOT NULL DEFAULT '',
    settings TEXT NOT NULL DEFAULT '',
    settings_seq INTEGER NOT NULL DEFAULT 0,
    command TEXT NOT NULL DEFAULT '',
    command_seq INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL DEFAULT 0
)`);
db.exec(`CREATE TABLE IF NOT EXISTS avatar_looks (
    twitch_id TEXT PRIMARY KEY,
    twitch_login TEXT NOT NULL DEFAULT '',
    look TEXT NOT NULL,
    updated_at INTEGER NOT NULL DEFAULT 0
)`);

const newKey = () => crypto.randomBytes(12).toString('base64url');

// ── Steuerpult ──────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS = {
  hypeMode: 'auto',          // auto: volle Fläche / viel Chat; on: immer; off: nie
  hypeDancers: 22,           // ab so vielen Chattern auf der Fläche
  hypeMsgs: 28,              // … oder so vielen Nachrichten in 30 s
  maxDancers: 60,
  extras: 0,                 // Statisten ohne Namensschild
  danceStyle: 'auto',        // auto | mixed | rave | classic
  bpm: 124,                  // Takt ohne Musik-Anbindung
  music: { enabled: false, port: 9500, reactive: true, showSong: true, sensitivity: 1 },
  effects: { confetti: true, fire: true, strobe: true, fog: true, lasers: true, sparks: true },
  groupDance: true,          // ab und zu tanzen alle denselben Schritt (beim Drop immer)
  title: '',
  countdownTo: null,         // Zeitpunkt (ms), auf den der Countdown zählt
  demo: false,               // Testmodus: simulierte Zuschauer tanzen (zum Ausprobieren, vor dem Stream ausschalten)
  theme: 'party',            // party | halloween | christmas (Deko, Lichtfarben, verkleidete Tänzer bzw. Weihnachtsmützen)
  dj: true,                  // Streamer steht als Figur hinter dem DJ-Pult
  intro: true,               // Stream Starting beginnt mit dem Auftritt (dunkler Saal, Streamer läuft auf die Bühne)
  // BRB-Planet (/overlay/brb): Modus, Thema (auto = Halloween-Thema oder Jahreszeit), Rückkehr-Zeitpunkt, eigene Zeile
  // showCard: Tafel unten links; race: Planetenlauf per !rennen (Anmeldezeit s, Pause zwischen Läufen min)
  brb: {
    mode: 'brb', theme: 'auto', backAt: null, text: '', showCard: true,
    race: { enabled: true, modsOnly: false, joinSec: 30, cooldownMin: 3 },
  },
  // Gamble-Overlay (/overlay/gamble): je Teil sichtbar, Lage (obere linke Ecke auf 1920×1080) und Größe;
  // demo spielt Beispiel-Ereignisse ab, damit man in OBS etwas zum Ausrichten hat
  gamble: {
    demo: false,
    rocket: { enabled: true, x: 1548, y: 32, scale: 1 },
    marbles: { enabled: true, x: 32, y: 32, scale: 1 },
    pot: { enabled: true, x: 750, y: 876, scale: 1 },
  },
};

const GAMBLE_PARTS = ['rocket', 'marbles', 'pot'];

const clampNum = (v, lo, hi, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
};
const oneOf = (v, list, def) => (list.includes(v) ? v : def);
const bool = (v, def) => (typeof v === 'boolean' ? v : def);

/** Eingehende Einstellungen prüfen; Unbekanntes fällt weg, Fehlendes kommt aus `base`. */
function sanitizeSettings(input, base = DEFAULT_SETTINGS) {
  const s = input && typeof input === 'object' ? input : {};
  const m = s.music && typeof s.music === 'object' ? s.music : {};
  const e = s.effects && typeof s.effects === 'object' ? s.effects : {};
  const cd = s.countdownTo == null ? null : clampNum(s.countdownTo, 0, Date.now() + 24 * 3600e3, null);
  const brbIn = s.brb && typeof s.brb === 'object' ? s.brb : {};
  const brbBase = base.brb || DEFAULT_SETTINGS.brb;
  const raceIn = brbIn.race && typeof brbIn.race === 'object' ? brbIn.race : {};
  const raceBase = brbBase.race || DEFAULT_SETTINGS.brb.race;
  const backAt = brbIn.backAt == null ? null : clampNum(brbIn.backAt, 0, Date.now() + 24 * 3600e3, null);
  return {
    hypeMode: oneOf(s.hypeMode, ['auto', 'on', 'off'], base.hypeMode),
    hypeDancers: Math.round(clampNum(s.hypeDancers, 3, 60, base.hypeDancers)),
    hypeMsgs: Math.round(clampNum(s.hypeMsgs, 5, 150, base.hypeMsgs)),
    maxDancers: Math.round(clampNum(s.maxDancers, 5, 60, base.maxDancers)),
    extras: Math.round(clampNum(s.extras, 0, 40, base.extras)),
    danceStyle: oneOf(s.danceStyle, ['auto', 'mixed', 'rave', 'classic'], base.danceStyle),
    bpm: Math.round(clampNum(s.bpm, 60, 200, base.bpm)),
    music: {
      enabled: bool(m.enabled, base.music.enabled),
      port: Math.round(clampNum(m.port, 1024, 65535, base.music.port)),
      reactive: bool(m.reactive, base.music.reactive),
      showSong: bool(m.showSong, base.music.showSong),
      sensitivity: clampNum(m.sensitivity, 0.4, 2.5, base.music.sensitivity),
    },
    effects: {
      confetti: bool(e.confetti, base.effects.confetti),
      fire: bool(e.fire, base.effects.fire),
      strobe: bool(e.strobe, base.effects.strobe),
      fog: bool(e.fog, base.effects.fog),
      lasers: bool(e.lasers, base.effects.lasers ?? true),
      sparks: bool(e.sparks, base.effects.sparks ?? true),
    },
    title: typeof s.title === 'string' ? s.title.slice(0, 120) : base.title,
    countdownTo: s.countdownTo === undefined ? base.countdownTo : cd,
    demo: bool(s.demo, base.demo ?? false),
    theme: oneOf(s.theme, ['party', 'halloween', 'christmas'], base.theme ?? 'party'),
    groupDance: bool(s.groupDance, base.groupDance ?? true),
    dj: bool(s.dj, base.dj ?? true),
    intro: bool(s.intro, base.intro ?? true),
    brb: {
      mode: oneOf(brbIn.mode, ['brb', 'difficulties'], brbBase.mode),
      theme: oneOf(brbIn.theme, ['auto', 'day', 'halloween', 'winter'], brbBase.theme),
      backAt: brbIn.backAt === undefined ? brbBase.backAt : backAt,
      text: typeof brbIn.text === 'string' ? brbIn.text.slice(0, 80) : brbBase.text,
      showCard: bool(brbIn.showCard, brbBase.showCard ?? true),
      race: {
        enabled: bool(raceIn.enabled, raceBase.enabled),
        modsOnly: bool(raceIn.modsOnly, raceBase.modsOnly),
        joinSec: Math.round(clampNum(raceIn.joinSec, 10, 120, raceBase.joinSec)),
        cooldownMin: Math.round(clampNum(raceIn.cooldownMin, 0, 30, raceBase.cooldownMin)),
      },
    },
    gamble: sanitizeGamble(s.gamble, base.gamble || DEFAULT_SETTINGS.gamble),
  };
}

function sanitizeGamble(input, base) {
  const g = input && typeof input === 'object' ? input : {};
  const out = { demo: bool(g.demo, base.demo ?? false) };
  for (const part of GAMBLE_PARTS) {
    const p = g[part] && typeof g[part] === 'object' ? g[part] : {};
    const b = base[part] || DEFAULT_SETTINGS.gamble[part];
    out[part] = {
      enabled: bool(p.enabled, b.enabled),
      x: Math.round(clampNum(p.x, -400, 1920, b.x)),
      y: Math.round(clampNum(p.y, -400, 1080, b.y)),
      scale: Math.round(clampNum(p.scale, 0.5, 2, b.scale) * 100) / 100,
    };
  }
  return out;
}

function parseSettings(text) {
  try { return sanitizeSettings(JSON.parse(text)); } catch { return { ...DEFAULT_SETTINGS }; }
}

const COMMANDS = new Set(['drop', 'fire', 'clearFloor', 'polonaise', 'intro', 'brbRace', 'brbRaceStop']);

function getOrCreateControl(userId, login) {
  let row = db.prepare('SELECT * FROM scene_controls WHERE user_id = ?').get(userId);
  if (!row) {
    db.prepare(`INSERT INTO scene_controls (user_id, overlay_key, twitch_login, settings, updated_at)
      VALUES (?, ?, ?, ?, ?)`).run(userId, newKey(), login || '', JSON.stringify(DEFAULT_SETTINGS), Date.now());
    row = db.prepare('SELECT * FROM scene_controls WHERE user_id = ?').get(userId);
  } else if (login && row.twitch_login !== login) {
    db.prepare('UPDATE scene_controls SET twitch_login = ? WHERE user_id = ?').run(login, userId);
    row.twitch_login = login;
  }
  return row;
}

const controlView = (row) => ({
  overlayKey: row.overlay_key,
  channel: row.twitch_login,
  settings: parseSettings(row.settings),
  settingsSeq: row.settings_seq,
  command: row.command ? JSON.parse(row.command) : null,
  commandSeq: row.command_seq,
});

function getControl(userId, login) {
  return controlView(getOrCreateControl(userId, login));
}

function saveSettings(userId, login, input) {
  const row = getOrCreateControl(userId, login);
  const next = sanitizeSettings(input, parseSettings(row.settings));
  db.prepare('UPDATE scene_controls SET settings = ?, settings_seq = settings_seq + 1, updated_at = ? WHERE user_id = ?')
    .run(JSON.stringify(next), Date.now(), userId);
  return getControl(userId, login);
}

function sendCommand(userId, login, type) {
  if (!COMMANDS.has(type)) return null;
  getOrCreateControl(userId, login);
  db.prepare('UPDATE scene_controls SET command = ?, command_seq = command_seq + 1, updated_at = ? WHERE user_id = ?')
    .run(JSON.stringify({ type, at: Date.now() }), Date.now(), userId);
  return getControl(userId, login);
}

function rotateKey(userId, login) {
  getOrCreateControl(userId, login);
  db.prepare('UPDATE scene_controls SET overlay_key = ? WHERE user_id = ?').run(newKey(), userId);
  return getControl(userId, login);
}

/**
 * Für die OBS-Quelle ohne Key: die Szenen sind nur für den Kanalbetreiber, also gelten seine Einstellungen.
 * Hat er das Steuerpult noch nie geöffnet, kommen die Standardwerte.
 */
function getLiveForUser(userId) {
  const row = userId ? db.prepare('SELECT * FROM scene_controls WHERE user_id = ?').get(String(userId)) : null;
  if (!row) {
    return {
      overlayKey: '', channel: '', settings: { ...DEFAULT_SETTINGS }, settingsSeq: 0, command: null, commandSeq: 0,
    };
  }
  return controlView(row);
}

/** Für die OBS-Quelle: Einstellungen + letzter Befehl zum Overlay-Key (oder null). */
function getLiveByKey(key) {
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{8,40}$/.test(key)) return null;
  const row = db.prepare('SELECT * FROM scene_controls WHERE overlay_key = ?').get(key);
  return row ? controlView(row) : null;
}

module.exports = {
  DEFAULT_SETTINGS, sanitizeSettings,
  getControl, saveSettings, sendCommand, rotateKey, getLiveByKey, getLiveForUser,
};
