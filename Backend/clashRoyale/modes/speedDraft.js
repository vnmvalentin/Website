// ── Speeddraft ──────────────────────────────────────────────────────────────
// Eine feste Zahl Karten liegt offen in einem Raster. Nach einem kurzen Countdown werden
// alle gleichzeitig aufgedeckt, und jeder klickt sich so schnell wie möglich acht Karten
// zusammen — ohne Zugreihenfolge, ohne Abklingzeit. Wer zuerst klickt, hat die Karte.
//
// Die Kartenzahl stellt der Host ein: mindestens Spieler × 8 (dann bleibt nichts übrig),
// nach oben bis zum ganzen Kartenpool (dann bleiben Karten liegen).
//
// Zwei Sicherungen, damit eine Runde immer endet:
//   • Zeitlimit — wer am Ende weniger als acht Karten hat (AFK, Verbindung weg), bekommt
//     den Rest zufällig aus dem, was noch im Raster liegt.
//   • Champion-Sackgasse — hat jemand schon zwei Champions und es liegen nur noch Champions
//     im Raster, kann er nichts mehr nehmen. Das ist endgültig (freie Felder werden nur
//     weniger), deshalb wird sein Deck sofort aus dem Restpool aufgefüllt statt bis zum
//     Zeitlimit zu warten.

const { getCardPool } = require('../core/cards');
const { lobbies, shuffle } = require('../core/lobbies');
const { clearTurnTimer } = require('../core/timers');
const { notifyDraftComplete } = require('../core/streamerFeed');
const { registerMode } = require('../core/registry');

const SPEED_DECK_SIZE     = 8;
const SPEED_COUNTDOWN_MS  = 5000;
const SPEED_TICK_MS       = 100;
const SPEED_TIME_DEFAULT  = 60;
const SPEED_TIME_MIN      = 10;
const SPEED_TIME_MAX      = 180;
// Bots greifen in menschlichem Tempo zu, damit eine Proberunde gegen sie nicht sofort vorbei ist
const SPEED_BOT_MIN_MS    = 700;
const SPEED_BOT_MAX_MS    = 1600;

const activePlayers = (lobby) => lobby.players.filter(p => !p.isSpectator && !p.left);

// Untergrenze der Kartenzahl. Mit mindestens zwei Spielern gerechnet — dieselbe Regel wie
// activePlayerCount() in core/modePresets.js, sonst würde ein Preset einen Wert ankündigen,
// den sanitize() hier anders klemmt, und der Client erkennte das Preset nicht als aktiv.
const minCardCount = (lobby) =>
  SPEED_DECK_SIZE * Math.max(2, lobby.players.filter(p => !p.isSpectator && !p.isAdmin && !p.left).length);

// Kartenzahl, mit der tatsächlich gespielt wird: Seit dem Einstellen kann jemand
// beigetreten sein, dann hebt die Untergrenze den Wert an.
function resolvedCardCount(lobby, active = activePlayers(lobby).length) {
  const wanted = Number.isInteger(lobby.speedCardCount) ? lobby.speedCardCount : 0;
  return Math.max(wanted, SPEED_DECK_SIZE * Math.max(1, active));
}

const championCount = (player) => (player.deck || []).filter(c => c.isChampion).length;

const plainCard = (c) => ({ id: c.id, name: c.name, rarity: c.rarity, isChampion: c.isChampion });

// Freie Felder, die dieser Spieler nehmen darf (Champion-Limit beachtet)
function pickableCells(g, player) {
  const champBlocked = championCount(player) >= 2;
  const out = [];
  g.grid.forEach((cell, i) => {
    if (cell.pickedBy === null && !(champBlocked && cell.card.isChampion)) out.push(i);
  });
  return out;
}

const publicPlayers = (lobby) => lobby.players.map(p => ({
  id: p.id, name: p.name, color: p.color, avatar: p.avatar || '',
  deck: p.deck || [], isSpectator: p.isSpectator ?? false,
}));

function buildSpeedState(lobby) {
  const g = lobby.game;
  const now = Date.now();
  // Während des Countdowns gehen KEINE Karten an die Clients — sonst könnte man sie im
  // Netzwerk-Tab vorab lesen und hätte beim Start einen Vorsprung.
  const revealed = now >= g.countdownUntil;
  return {
    type: 'speed-draft',
    finished: g.finished,
    revealed,
    countdownUntil: g.countdownUntil,
    endsAt: g.endsAt,
    timeSeconds: g.timeSeconds,
    deckSize: SPEED_DECK_SIZE,
    serverNow: now,
    grid: g.grid.map(cell => ({ card: revealed ? cell.card : null, pickedBy: cell.pickedBy })),
    players: publicPlayers(lobby),
  };
}

const emitState = (lobby, io) => io.to(lobby.code).emit('clash:speed:state', buildSpeedState(lobby));

// Karte ins Deck legen und das Feld belegen — ohne Prüfung, die macht der Aufrufer
function takeCell(g, player, cellIndex) {
  const cell = g.grid[cellIndex];
  cell.pickedBy = player.id;
  player.deck = [...(player.deck || []), plainCard(cell.card)];
}

// Deck aus dem Restpool auffüllen: zuerst Karten, die gar nicht im Raster lagen, dann
// alles, was in keinem Deck steckt. Nur für Spieler, die im Raster nichts mehr nehmen können.
function fillFromPool(lobby, player) {
  const g = lobby.game;
  const inDecks = new Set(lobby.players.flatMap(p => (p.deck || []).map(c => c.id)));
  const inGrid = new Set(g.grid.map(cell => cell.card.id));
  const rest = shuffle(getCardPool(lobby).filter(c => !inDecks.has(c.id)));
  const ordered = [...rest.filter(c => !inGrid.has(c.id)), ...rest.filter(c => inGrid.has(c.id))];
  for (const card of ordered) {
    if ((player.deck || []).length >= SPEED_DECK_SIZE) break;
    if (card.isChampion && championCount(player) >= 2) continue;
    // Liegt die Karte noch frei im Raster, gilt sie dort ab jetzt als vergeben
    const cell = g.grid.find(c => c.card.id === card.id && c.pickedBy === null);
    if (cell) cell.pickedBy = player.id;
    player.deck = [...(player.deck || []), plainCard(card)];
  }
}

// Spieler in der Champion-Sackgasse (oder vor leerem Raster) sofort auffüllen.
// Gibt true zurück, wenn sich dadurch etwas geändert hat.
function resolveStuckPlayers(lobby) {
  const g = lobby.game;
  let changed = false;
  for (const p of activePlayers(lobby)) {
    if ((p.deck || []).length >= SPEED_DECK_SIZE) continue;
    if (pickableCells(g, p).length > 0) continue;
    const before = (p.deck || []).length;
    fillFromPool(lobby, p);
    if ((p.deck || []).length !== before) changed = true;
  }
  return changed;
}

function finishSpeed(lobby, io) {
  const g = lobby.game;
  if (!g || g.type !== 'speed-draft' || g.finished) return;
  clearTurnTimer(lobby);

  // Zeit abgelaufen (oder alle fertig): offene Deck-Plätze zufällig aus dem Raster füllen,
  // erst danach — falls das Raster nichts Passendes mehr hergibt — aus dem Restpool.
  for (const p of activePlayers(lobby)) {
    while ((p.deck || []).length < SPEED_DECK_SIZE) {
      const options = pickableCells(g, p);
      if (!options.length) break;
      takeCell(g, p, options[Math.floor(Math.random() * options.length)]);
    }
    if ((p.deck || []).length < SPEED_DECK_SIZE) fillFromPool(lobby, p);
  }

  g.finished = true;
  if (!lobby.history) lobby.history = [];
  lobby.history.push({
    gameNum: lobby.history.length + 1,
    mode: 'speed-draft',
    players: lobby.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar || '', deck: [...(p.deck || [])], isSpectator: p.isSpectator ?? false })),
  });
  emitState(lobby, io);
  io.to(lobby.code).emit('clash:gameOver', { players: publicPlayers(lobby) });
  notifyDraftComplete(lobby, io);
}

// Nach jeder Änderung an Decks oder Spielerliste: Sackgassen auflösen, Ende prüfen.
// Gibt true zurück, wenn das Spiel dadurch beendet wurde.
function settle(lobby, io) {
  const g = lobby.game;
  if (!g || g.type !== 'speed-draft' || g.finished) return false;
  const filled = resolveStuckPlayers(lobby);
  const active = activePlayers(lobby);
  if (active.length && active.every(p => (p.deck || []).length >= SPEED_DECK_SIZE)) {
    finishSpeed(lobby, io);
    return true;
  }
  // Aufgefüllte Decks kennt noch kein Client — der schlanke Pick-Event reicht dafür nicht
  if (filled) emitState(lobby, io);
  return false;
}

// Zugriff ausführen. Liefert { ok } bzw. { ok: false, reason } für die Rückmeldung am Klick.
function applyPick(lobby, player, cellIndex, io) {
  const g = lobby.game;
  if (Date.now() < g.countdownUntil) return { ok: false, reason: 'countdown' };
  const cell = g.grid[cellIndex];
  if (cell.pickedBy !== null) return { ok: false, reason: 'taken' };
  if ((player.deck || []).length >= SPEED_DECK_SIZE) return { ok: false, reason: 'deckfull' };
  if (cell.card.isChampion && championCount(player) >= 2) return { ok: false, reason: 'champion' };

  takeCell(g, player, cellIndex);
  // Schlanker Event statt des ganzen Rasters: In diesem Modus fallen mehrere Zugriffe pro
  // Sekunde an, und jeder soll bei allen sofort sichtbar sein.
  io.to(lobby.code).emit('clash:speed:picked', {
    cellIndex, playerId: player.id, card: plainCard(cell.card), serverNow: Date.now(),
  });
  settle(lobby, io);
  return { ok: true };
}

const botDelay = () => SPEED_BOT_MIN_MS + Math.random() * (SPEED_BOT_MAX_MS - SPEED_BOT_MIN_MS);

function startSpeedTick(lobby, io) {
  clearTurnTimer(lobby);
  const g = lobby.game;
  g.timerInterval = setInterval(() => {
    if (lobby.game !== g || g.finished) return;
    const now = Date.now();
    if (now < g.countdownUntil) return;

    // Countdown vorbei: jetzt erst gehen die Karten an alle — in einem Rutsch
    if (!g.revealSent) {
      g.revealSent = true;
      emitState(lobby, io);
      if (settle(lobby, io)) return;
    }

    if (now >= g.endsAt) { finishSpeed(lobby, io); return; }

    for (const p of activePlayers(lobby)) {
      if (!p.isBot || (p.deck || []).length >= SPEED_DECK_SIZE) continue;
      if (!g.botNextAt[p.id]) { g.botNextAt[p.id] = now + botDelay(); continue; }
      if (now < g.botNextAt[p.id]) continue;
      g.botNextAt[p.id] = now + botDelay();
      const options = pickableCells(g, p);
      if (!options.length) continue;
      applyPick(lobby, p, options[Math.floor(Math.random() * options.length)], io);
      if (g.finished) return;
    }
  }, SPEED_TICK_MS);
}

function startSpeedDraft(lobby, io) {
  const count = resolvedCardCount(lobby);
  const timeSeconds = Math.max(SPEED_TIME_MIN, Math.min(SPEED_TIME_MAX, lobby.speedTimeSeconds || SPEED_TIME_DEFAULT));
  const now = Date.now();
  const countdownUntil = now + SPEED_COUNTDOWN_MS;
  const cards = shuffle(getCardPool(lobby)).slice(0, count);

  lobby.players.forEach(p => { p.deck = []; });
  lobby.game = {
    type: 'speed-draft',
    grid: cards.map(card => ({ card, pickedBy: null })),
    timeSeconds,
    countdownUntil,
    endsAt: countdownUntil + timeSeconds * 1000,
    revealSent: false,
    botNextAt: {},
    finished: false,
    timerInterval: null,
  };

  io.to(lobby.code).emit('clash:gameStart', { mode: 'speed-draft' });
  emitState(lobby, io);
  startSpeedTick(lobby, io);
}

registerMode({
  id: 'speed-draft',
  gameType: 'speed-draft',
  settings: {
    speedCardCount: {
      default: 24,
      event: 'clash:setSpeedCardCount',
      payloadKey: 'count',
      // Bereich: Spieler × 8 bis zum ganzen Kartenpool. Reicht der Pool nicht einmal für
      // die Untergrenze, wird die Änderung abgelehnt — die Lobby sperrt dann den Start.
      sanitize: (v, lobby) => {
        const n = Math.round(Number(v));
        if (!Number.isFinite(n)) return undefined;
        const min = minCardCount(lobby);
        const max = getCardPool(lobby).length;
        if (max < min) return undefined;
        return Math.max(min, Math.min(max, n));
      },
    },
    speedTimeSeconds: {
      default: SPEED_TIME_DEFAULT,
      event: 'clash:setSpeedTime',
      payloadKey: 'seconds',
      sanitize: (v) => Math.max(SPEED_TIME_MIN, Math.min(SPEED_TIME_MAX, Math.round(Number(v)) || SPEED_TIME_DEFAULT)),
    },
  },
  requiredPool: (lobby, active) => resolvedCardCount(lobby, active),
  start: (lobby, io) => startSpeedDraft(lobby, io),
  buildState: (lobby) => ({ event: 'clash:speed:state', payload: buildSpeedState(lobby) }),
  remapPlayerId: (game, oldId, newId) => {
    (game.grid || []).forEach(c => { if (c.pickedBy === oldId) c.pickedBy = newId; });
    if (game.botNextAt?.[oldId]) { game.botNextAt[newId] = game.botNextAt[oldId]; delete game.botNextAt[oldId]; }
  },
  // Geht jemand, sind die übrigen vielleicht schon alle fertig
  onPlayerLeft: (lobby, io) => {
    if (lobby.game.finished) return;
    if (!settle(lobby, io)) emitState(lobby, io);
  },
  // Wird jemand Zuschauer, kann das Spiel dadurch beendet sein; kommt jemand neu dazu,
  // reicht das Raster vielleicht nicht mehr für ihn — beides fängt settle() ab.
  onSpectatorChanged: (lobby, io) => {
    if (lobby.game.finished) return;
    if (!settle(lobby, io)) emitState(lobby, io);
  },
  socketHandlers: {
    'clash:speed:pick': ({ socket, io }, { code, cellIndex }) => {
      const lobby = lobbies.get(code);
      if (!lobby?.game || lobby.game.type !== 'speed-draft' || lobby.game.finished) return;
      const g = lobby.game;
      const player = lobby.players.find(p => p.id === socket.id);
      if (!player || player.isSpectator || player.left) return;
      if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= g.grid.length) return;
      const res = applyPick(lobby, player, cellIndex, io);
      if (!res.ok) socket.emit('clash:speed:denied', { cellIndex, reason: res.reason });
    },
  },
});

// Für Tests
module.exports = {
  SPEED_DECK_SIZE, SPEED_COUNTDOWN_MS,
  resolvedCardCount, buildSpeedState, applyPick, finishSpeed, settle, startSpeedDraft,
};
