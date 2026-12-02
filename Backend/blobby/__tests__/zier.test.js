// Blobby: Accessoire des Blobs (Laden) — der Server prüft die Zahl nur, merkt sie je Verbindung und gibt sie mit den
// Spielern weiter; auch wer als Zuschauer wartet und nachrückt, behält sein Accessoire. npm test -- blobby
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { _intern: B } = require('../socket');

function fakeIo() {
  const sent = [];
  return { sent, to: (id) => ({ emit: (ev, data) => sent.push({ id, ev, data }) }) };
}

test('Accessoire: nur kleine ganze Zahlen, alles andere wird zu „ohne“', () => {
  assert.equal(B.cleanZier(2), 2);
  assert.equal(B.cleanZier(15), 15);
  for (const x of [16, -1, 1.5, '2', null, undefined, {}]) assert.equal(B.cleanZier(x), 0, String(x));
});

test('Accessoire geht mit den Spielern raus; nachrückende Zuschauer behalten ihres', () => {
  const game = B.newGame('ZIER' + Math.random().toString(36).slice(2, 5), B.sanitizeSettings({}));
  game.zier.set('s1', 1);
  game.players[1] = { name: 'Mia', connected: true, socketId: 's1', disconnectTimer: null, conn: 1, zier: B.zierVon(game, 's1') };
  game.spectators.set('s2', 'Ben');
  game.zier.set('s2', 2);
  B.promoteSpectator(game, 2, 's2', 'Ben', fakeIo());
  const players = B.sanitize(game).players;
  assert.equal(players[1].zier, 1);
  assert.equal(players[2].zier, 2);
  assert.equal(players[2].name, 'Ben');
  assert.equal(B.zierVon(game, 'unbekannt'), 0);
});

test('Stoff, Ball und Platz: kleine ganze Zahlen je Verbindung, mit den Spielern weitergereicht', () => {
  assert.deepEqual(B.cleanLook({ stoff: 3, ball: 31, platz: 1 }), { stoff: 3, ball: 31, platz: 1 });
  assert.deepEqual(B.cleanLook({ stoff: 32, ball: -1, platz: '2', mehr: 5 }), { stoff: 0, ball: 0, platz: 0 });
  for (const x of [null, undefined, 7, 'x', []]) assert.deepEqual(B.cleanLook(x), { stoff: 0, ball: 0, platz: 0 }, String(x));

  const game = B.newGame('LOOK1', B.sanitizeSettings({}));
  game.look.set('s1', B.cleanLook({ stoff: 2, ball: 5, platz: 3 }));
  game.players[1] = { name: 'Mia', connected: true, socketId: 's1', disconnectTimer: null, conn: 1, zier: 0, look: B.lookVon(game, 's1') };
  game.players[2] = { name: 'Tom', connected: true, socketId: 's2', disconnectTimer: null, conn: 2, zier: 0, look: B.lookVon(game, 's2') };
  const { players } = B.sanitize(game);
  assert.deepEqual([players[1].stoff, players[1].ball, players[1].platz], [2, 5, 3]);
  assert.deepEqual([players[2].stoff, players[2].ball, players[2].platz], [0, 0, 0], 'ohne Angabe: Standard');
  // Spieler aus der Zeit vor den Designs (kein look-Feld) dürfen nichts kaputt machen
  game.players[2] = { name: 'Alt', connected: true, socketId: 's3', disconnectTimer: null, conn: 3 };
  assert.equal(B.sanitize(game).players[2].stoff, 0);
});

test('Blobby 3D: der Worldflip-Blob wird gesäubert und mit den Spielern weitergereicht', () => {
  assert.deepEqual(B.cleanSkin({ c: 2, h: 27, f: 3, m: 4, o: 63, a: 64, x: 9 }), { c: 2, h: 27, f: 3, m: 4, o: 63, a: 0 });
  assert.equal(B.cleanSkin(null), null);
  assert.equal(B.cleanSkin('x'), null);
  const game = B.newGame('SKIN1', B.sanitizeSettings({}));
  game.skin.set('s1', B.cleanSkin({ c: 1, h: 2, f: 3 }));
  game.players[1] = { name: 'Mia', connected: true, socketId: 's1', disconnectTimer: null, conn: 1, skin: B.skinVon(game, 's1') };
  game.players[2] = { name: 'Tom', connected: true, socketId: 's2', disconnectTimer: null, conn: 2, skin: B.skinVon(game, 's2') };
  const { players } = B.sanitize(game);
  assert.deepEqual(players[1].skin, { c: 1, h: 2, f: 3, m: 0, o: 0, a: 0 });
  assert.equal(players[2].skin, null, 'ohne Angabe: der Browser nimmt das Aussehen des Platzes');
});
