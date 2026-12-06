// Elixir Auction: Gebote sind eine Auswahl, die bis zum Ablauf der Uhr änderbar bleibt (seit 4.12.2026).
const test = require('node:test');
const assert = require('node:assert/strict');

// streamerFeed öffnet über crStreamerStore eine echte Datenbank-Datei — hier nur eine Attrappe.
const feedPath = require.resolve('../../core/streamerFeed');
const noop = () => {};
require.cache[feedPath] = {
  id: feedPath, filename: feedPath, loaded: true,
  exports: { lobbyStreamerIds: () => [], emitStreamerEvent: noop, buildDeckFeedPayload: noop, updateDeckFeeds: noop, notifyDraftComplete: noop },
};

require('../elixirAuction');
const registry = require('../../core/registry');
const { lobbies } = require('../../core/lobbies');
const { clearTurnTimer } = require('../../core/timers');

const mode = registry.getMode('auction');
const select = mode.socketHandlers['clash:auction:select'];

function fakeIo() {
  const events = [];
  return {
    events,
    to: (room) => ({ emit: (event, payload) => events.push({ room, event, payload }) }),
    last: (name) => [...events].reverse().find(e => e.event === name)?.payload,
    count: (name) => events.filter(e => e.event === name).length,
  };
}

let codeNr = 0;
function makeLobby(playerCount, extra = {}) {
  const code = `AUK${++codeNr}`;
  const lobby = {
    code,
    mode: 'auction',
    players: Array.from({ length: playerCount }, (_, i) => ({
      id: `p${i + 1}`, name: `Spieler ${i + 1}`, color: '#fff', avatar: 'knight', deck: [], isSpectator: false,
    })),
    excludedCards: [],
    timerSeconds: 60,
    cardsPerRound: playerCount,
    startElixir: 100,
    motherWitchEnabled: false,
    ...extra,
  };
  lobbies.set(code, lobby);
  return lobby;
}

const sock = (id) => ({ id, emit: noop });

function started(t, playerCount = 2) {
  // Uhr und Folgerunde laufen über Zeitgeber — im Test nur von Hand weiterdrehen
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const io = fakeIo();
  const lobby = makeLobby(playerCount);
  mode.start(lobby, io);
  t.after(() => { clearTurnTimer(lobby); lobbies.delete(lobby.code); });
  // Ausgelegt wird zufällig; liegt ein Champion dabei, fehlt bei zwei Karten die zweite zum Wechseln und der Test
  // schlägt nur manchmal an. Deshalb hier nur Kopien ohne Champion (der Champion-Test legt seine Karten selbst).
  lobby.game.currentCards = lobby.game.currentCards.map(c => ({ ...c, isChampion: false }));
  return { io, lobby, g: lobby.game };
}

const firstNonChampion = (g) => g.currentCards.findIndex(c => !c.isChampion);

test('Karte und Gebot in beliebiger Reihenfolge wählen und ändern', (t) => {
  const { io, lobby, g } = started(t);
  const a = firstNonChampion(g);
  const b = g.currentCards.findIndex((c, i) => i !== a && !c.isChampion);

  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 10 });
  assert.deepEqual(g.bids.p1, { cardIndex: a, amount: 10 });
  // Nur den Betrag ändern
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 35 });
  assert.deepEqual(g.bids.p1, { cardIndex: a, amount: 35 });
  // Karte wechseln
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: b, amount: 35 });
  assert.deepEqual(g.bids.p1, { cardIndex: b, amount: 35 });
  // Mehr als das Guthaben geht nicht
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: b, amount: 500 });
  assert.equal(g.bids.p1.amount, 100);
  // Zurücknehmen
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: -1 });
  assert.equal(g.bids.p1, undefined);
  // Die anderen erfahren nur, wenn sich die ANZAHL ändert (wählen, zurücknehmen), nicht jede Änderung
  assert.equal(io.count('clash:auctionBidUpdate'), 2);
  assert.equal(g.phase, 'bidding');
});

test('Alle gewählt: keine sofortige Auflösung, die Uhr springt auf 5 Sekunden', (t) => {
  const { io, lobby, g } = started(t, 3);
  const a = firstNonChampion(g);
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 5 });
  select({ socket: sock('p2'), io }, { code: lobby.code, cardIndex: a, amount: 7 });
  assert.equal(g.timerRemaining, 60);
  select({ socket: sock('p3'), io }, { code: lobby.code, cardIndex: a, amount: 9 });
  assert.equal(g.phase, 'bidding');
  assert.equal(g.timerRemaining, 5);
  // Zurücknehmen verlängert nicht wieder
  select({ socket: sock('p3'), io }, { code: lobby.code, cardIndex: -1 });
  assert.equal(g.timerRemaining, 5);
  // Eine Uhr, die schon unter 5 steht, wird nicht hochgesetzt
  g.timerRemaining = 2;
  select({ socket: sock('p3'), io }, { code: lobby.code, cardIndex: a, amount: 9 });
  assert.equal(g.timerRemaining, 2);
});

test('Gewertet wird, was beim Ablauf der Uhr gewählt ist', (t) => {
  const { io, lobby, g } = started(t);
  const a = firstNonChampion(g);
  const b = g.currentCards.findIndex((c, i) => i !== a && !c.isChampion);
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 10 });
  select({ socket: sock('p2'), io }, { code: lobby.code, cardIndex: b, amount: 20 });
  // p1 überlegt es sich in der Restzeit anders und überbietet p2 auf Karte b
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: b, amount: 25 });
  t.mock.timers.tick(5000);
  assert.equal(g.phase, 'reveal');
  const reveal = io.last('clash:auctionReveal');
  assert.equal(reveal.winners[b], 'p1');
  const [p1, p2] = lobby.players;
  assert.equal(p1.elixir, 75);
  assert.equal(p2.elixir, 80);
  assert.equal(p1.deck[0].id, g.currentCards[b].id);
});

test('Letzte Runde: das ganze Guthaben zählt, egal was gewählt war', (t) => {
  const { io, lobby, g } = started(t);
  g.round = g.maxRounds; // macht die laufende Runde zur letzten
  const a = firstNonChampion(g);
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 3 });
  assert.equal(g.bids.p1.amount, 100);
});

test('Eigene Auswahl steckt im Spielstand des Spielers, fremde nicht', (t) => {
  const { io, lobby, g } = started(t);
  const a = firstNonChampion(g);
  select({ socket: sock('p1'), io }, { code: lobby.code, cardIndex: a, amount: 12 });
  const mine = mode.buildState(lobby, sock('p1')).payload;
  const other = mode.buildState(lobby, sock('p2')).payload;
  assert.deepEqual(mine.myBid, { cardIndex: a, amount: 12 });
  assert.equal(other.myBid, null);
  assert.equal(other.bids, undefined);
});

test('Champion-Limit gilt auch für die Auswahl', (t) => {
  const { io, lobby, g } = started(t);
  const champ = { id: 'golden-knight', name: 'Golden Knight', rarity: 'Champion', isChampion: true };
  g.currentCards[0] = champ;
  lobby.players[0].deck = [
    { id: 'archer-queen', isChampion: true }, { id: 'skeleton-king', isChampion: true },
  ];
  const errors = [];
  select({ socket: { id: 'p1', emit: (e, p) => errors.push(p) }, io }, { code: lobby.code, cardIndex: 0, amount: 5 });
  assert.equal(g.bids.p1, undefined);
  assert.equal(errors.length, 1);
});
