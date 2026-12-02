const test = require('node:test');
const assert = require('node:assert/strict');

// streamerFeed öffnet über crStreamerStore eine echte Datenbank-Datei — hier nur eine Attrappe.
const feedPath = require.resolve('../../core/streamerFeed');
const noop = () => {};
require.cache[feedPath] = {
  id: feedPath, filename: feedPath, loaded: true,
  exports: { lobbyStreamerIds: () => [], emitStreamerEvent: noop, buildDeckFeedPayload: noop, updateDeckFeeds: noop, notifyDraftComplete: noop },
};

const speed = require('../speedDraft');
const registry = require('../../core/registry');
const { clearTurnTimer } = require('../../core/timers');
const { ALL_CARDS } = require('../../core/cards');

const mode = registry.getMode('speed-draft');

function fakeIo() {
  const events = [];
  return {
    events,
    to: () => ({ emit: (event, payload) => events.push({ event, payload }) }),
    last: (name) => [...events].reverse().find(e => e.event === name)?.payload,
    count: (name) => events.filter(e => e.event === name).length,
  };
}

function makeLobby(playerCount, extra = {}) {
  return {
    code: 'TEST01',
    mode: 'speed-draft',
    players: Array.from({ length: playerCount }, (_, i) => ({
      id: `p${i + 1}`, name: `Spieler ${i + 1}`, color: '#fff', avatar: 'knight', deck: [], isSpectator: false,
    })),
    excludedCards: [],
    speedCardCount: 24,
    speedTimeSeconds: 60,
    ...extra,
  };
}

// Spiel starten und den Countdown überspringen
function started(lobby, io) {
  speed.startSpeedDraft(lobby, io);
  lobby.game.countdownUntil = 0;
  return lobby.game;
}

const freeCell = (g, pred = () => true) => g.grid.findIndex(c => c.pickedBy === null && pred(c.card));

test('Kartenzahl: mindestens Spieler × 8, nach oben bis zum Pool', () => {
  const lobby = makeLobby(3);
  const spec = mode.settings.speedCardCount;
  assert.equal(spec.sanitize(10, lobby), 24);
  assert.equal(spec.sanitize(40, lobby), 40);
  assert.equal(spec.sanitize(9999, lobby), ALL_CARDS.length);
  assert.equal(spec.sanitize('abc', lobby), undefined);
  // Pool kleiner als die Untergrenze → abgelehnt
  const tiny = makeLobby(3, { excludedCards: ALL_CARDS.slice(20).map(c => c.id) });
  assert.equal(spec.sanitize(24, tiny), undefined);
  // Seit dem Einstellen ist jemand beigetreten: gespielt wird mit der angehobenen Zahl
  assert.equal(mode.requiredPool(makeLobby(4, { speedCardCount: 24 }), 4), 32);
  assert.equal(mode.requiredPool(makeLobby(2, { speedCardCount: 50 }), 2), 50);
});

test('Während des Countdowns gehen keine Karten raus und Klicks zählen nicht', () => {
  const lobby = makeLobby(2, { speedCardCount: 20 });
  const io = fakeIo();
  speed.startSpeedDraft(lobby, io);
  const state = io.last('clash:speed:state');
  assert.equal(state.grid.length, 20);
  assert.equal(state.revealed, false);
  assert.ok(state.grid.every(c => c.card === null));
  assert.deepEqual(speed.applyPick(lobby, lobby.players[0], 0, io), { ok: false, reason: 'countdown' });
  clearTurnTimer(lobby);
});

test('Wer zuerst klickt, hat die Karte — ohne Abklingzeit', () => {
  const lobby = makeLobby(2, { speedCardCount: 30 });
  const io = fakeIo();
  const g = started(lobby, io);
  const [a, b] = lobby.players;
  const idx = freeCell(g, c => !c.isChampion);
  assert.equal(speed.applyPick(lobby, a, idx, io).ok, true);
  assert.deepEqual(speed.applyPick(lobby, b, idx, io), { ok: false, reason: 'taken' });
  // direkt hintereinander weitere Karten
  for (let i = 0; i < 3; i++) assert.equal(speed.applyPick(lobby, a, freeCell(g, c => !c.isChampion), io).ok, true);
  assert.equal(a.deck.length, 4);
  assert.equal(io.count('clash:speed:picked'), 4);
  assert.equal(io.last('clash:speed:picked').playerId, 'p1');
  clearTurnTimer(lobby);
});

test('Volles Deck und Champion-Limit werden abgelehnt', () => {
  // Raster von Hand: 3 Champions vorn, danach normale Karten
  const lobby = makeLobby(2);
  const io = fakeIo();
  const g = started(lobby, io);
  const champs = ALL_CARDS.filter(c => c.isChampion).slice(0, 3);
  const normal = ALL_CARDS.filter(c => !c.isChampion).slice(0, 21);
  g.grid = [...champs, ...normal].map(card => ({ card, pickedBy: null }));
  const [a] = lobby.players;
  assert.equal(speed.applyPick(lobby, a, 0, io).ok, true);
  assert.equal(speed.applyPick(lobby, a, 1, io).ok, true);
  assert.deepEqual(speed.applyPick(lobby, a, 2, io), { ok: false, reason: 'champion' });
  for (let i = 3; i < 9; i++) assert.equal(speed.applyPick(lobby, a, i, io).ok, true);
  assert.equal(a.deck.length, 8);
  assert.deepEqual(speed.applyPick(lobby, a, 9, io), { ok: false, reason: 'deckfull' });
  clearTurnTimer(lobby);
});

test('Spiel endet, sobald alle acht Karten haben; bei der Mindestzahl bleibt nichts übrig', () => {
  const lobby = makeLobby(2, { speedCardCount: 16 });
  const io = fakeIo();
  const g = started(lobby, io);
  // Keine Champions im Raster, damit die Aufteilung ohne Sackgasse aufgeht
  g.grid = ALL_CARDS.filter(c => !c.isChampion).slice(0, 16).map(card => ({ card, pickedBy: null }));
  for (let i = 0; i < 16; i++) speed.applyPick(lobby, lobby.players[i % 2], i, io);
  assert.equal(g.finished, true);
  assert.ok(g.grid.every(c => c.pickedBy !== null));
  assert.equal(io.count('clash:gameOver'), 1);
  assert.ok(io.last('clash:gameOver').players.every(p => p.deck.length === 8));
  assert.equal(lobby.history.at(-1).mode, 'speed-draft');
});

test('Champion-Sackgasse: wer nichts mehr nehmen darf, wird sofort aus dem Restpool aufgefüllt', () => {
  const lobby = makeLobby(2, { speedCardCount: 16 });
  const io = fakeIo();
  const g = started(lobby, io);
  const champs = ALL_CARDS.filter(c => c.isChampion).slice(0, 4);
  const normal = ALL_CARDS.filter(c => !c.isChampion).slice(0, 12);
  g.grid = [...champs, ...normal].map(card => ({ card, pickedBy: null }));
  const [a, b] = lobby.players;
  // a: 2 Champions + 5 normale, b: 7 normale → übrig bleiben 2 Champions
  speed.applyPick(lobby, a, 0, io); speed.applyPick(lobby, a, 1, io);
  for (let i = 4; i < 9; i++) speed.applyPick(lobby, a, i, io);
  for (let i = 9; i < 16; i++) speed.applyPick(lobby, b, i, io);
  // a konnte nichts mehr nehmen → Deck ist trotzdem voll, mit höchstens 2 Champions
  assert.equal(a.deck.length, 8);
  assert.equal(a.deck.filter(c => c.isChampion).length, 2);
  assert.equal(g.finished, false);
  assert.equal(speed.applyPick(lobby, b, 2, io).ok, true);
  assert.equal(g.finished, true);
  const ids = [...a.deck, ...b.deck].map(c => c.id);
  assert.equal(new Set(ids).size, 16);
});

test('Zeitlimit: offene Plätze werden zufällig aus dem Raster gefüllt, keine Karte doppelt', (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const lobby = makeLobby(3, { speedCardCount: 30, speedTimeSeconds: 10 });
  const io = fakeIo();
  speed.startSpeedDraft(lobby, io);
  t.mock.timers.tick(speed.SPEED_COUNTDOWN_MS + 200);
  // Nach dem Countdown geht das aufgedeckte Raster genau einmal an alle
  const revealed = io.last('clash:speed:state');
  assert.equal(revealed.revealed, true);
  assert.ok(revealed.grid.every(c => c.card && c.card.id));
  assert.equal(io.count('clash:speed:state'), 2);

  const g = lobby.game;
  speed.applyPick(lobby, lobby.players[0], g.grid.findIndex(c => !c.card.isChampion), io);
  t.mock.timers.tick(10_000);
  assert.equal(g.finished, true);
  for (const p of lobby.players) {
    assert.equal(p.deck.length, 8);
    assert.ok(p.deck.filter(c => c.isChampion).length <= 2);
  }
  const ids = lobby.players.flatMap(p => p.deck.map(c => c.id));
  assert.equal(new Set(ids).size, 24);
  assert.equal(g.grid.filter(c => c.pickedBy === null).length, 6);
  assert.equal(io.count('clash:gameOver'), 1);
});

test('Bots greifen von selbst zu und beenden die Runde', (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const lobby = makeLobby(2, { speedCardCount: 40, speedTimeSeconds: 60 });
  lobby.players.forEach(p => { p.isBot = true; });
  const io = fakeIo();
  speed.startSpeedDraft(lobby, io);
  // In kleinen Schritten: die Bots richten sich nach der Uhr, nicht nach der Zahl der Ticks
  for (let i = 0; i < 250 && !lobby.game.finished; i++) t.mock.timers.tick(100);
  assert.equal(lobby.game.finished, true);
  assert.ok(io.count('clash:speed:picked') >= 14);
});

test('Verlässt jemand das Spiel, endet es, wenn die übrigen fertig sind; Reconnect hängt Felder um', () => {
  const lobby = makeLobby(2, { speedCardCount: 30 });
  const io = fakeIo();
  const g = started(lobby, io);
  g.grid = ALL_CARDS.filter(c => !c.isChampion).slice(0, 30).map(card => ({ card, pickedBy: null }));
  for (let i = 0; i < 8; i++) speed.applyPick(lobby, lobby.players[0], i, io);
  assert.equal(g.finished, false);
  mode.remapPlayerId(g, 'p1', 'neu');
  assert.equal(g.grid[0].pickedBy, 'neu');
  lobby.players[1].left = true;
  mode.onPlayerLeft(lobby, io, 'p2');
  assert.equal(g.finished, true);
});
