// Partykeller, Runde 46 (28.11.2026): Bierpong mit Zügen (immer abwechselnd, ein Ball zur Zeit), Airhockey mit
// Schlägen aus dem Browser, Hof größer mit der Hüpfburg.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const B = require("../bierpong");

function aufbau() {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const alle = (id, ev) => sent.filter((m) => m.id === id && m.ev === ev).map((m) => m.data);
  return { k, sent, letzte, alle, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Bierpong rein: nach jedem Wurf das andere Ende; allein darf man gleich wieder; nie zwei Bälle in der Luft", () => {
  const st = B.neu(5000);
  const beide = [true, true];
  assert.equal(B.darf(st, 0, beide, 0), null, "am Anfang darf jedes Ende");
  assert.equal(B.darf(st, 1, beide, 0), null);
  assert.ok(B.wurf(st, 0, 0.9, 0, 0, () => 0.5, 0, beide));
  assert.equal(st.dran, 1);
  assert.equal(B.darf(st, 1, beide, 100), "fliegt", "der Ball ist noch in der Luft");
  assert.equal(B.wurf(st, 1, -0.9, 0, 0, () => 0.5, 100, beide), null);
  assert.equal(B.darf(st, 0, beide, B.FLUG_MS + 1), "zug", "dasselbe Ende nicht zweimal");
  assert.equal(B.darf(st, 1, beide, B.FLUG_MS + 1), null);
  // steht am anderen Ende niemand, darf man allein weiterwerfen
  assert.equal(B.darf(st, 0, [true, false], B.FLUG_MS + 1), null);
  assert.ok(B.wurf(st, 0, 0.9, 0, 0, () => 0.5, B.FLUG_MS + 1, [true, false]));
  assert.equal(st.nr, 2);
  // Stand: dran und seit für die Seiten
  const s = B.sicht(st);
  assert.equal(s.dran, 1);
  assert.equal(s.seit, 5000);
  assert.equal(s.nr, 2);
  // neu: wer anfängt, kann vorgegeben werden
  assert.equal(B.neu(9000, 1).dran, 1);
  assert.equal(B.neu(9000, 7).dran, null);
});

test("Bierpong: abwechselnd an zwei Enden; wer außer der Reihe wirft, bekommt einen Hinweis", () => {
  const a = aufbau();
  a.k.ort("s1", { x: K.PONG.x - 1.9, z: K.PONG.z, r: 0 });
  a.k.ort("s2", { x: K.PONG.x + 1.9, z: K.PONG.z, r: 0 });
  const [zx, zy] = B.becherOrte(1)[5];
  assert.equal(a.k.pong("s1", { x: zx, y: zy }).treffer, true);
  assert.equal(a.letzte("s2", "pk:pong").stand.dran, 1);
  a.vor(K.PONG_MS + 10);
  const r = a.k.pong("s1", { x: zx, y: zy });
  assert.equal(r.ok, false);
  assert.match(r.error, /andere Ende/);
  // Ben wirft, gleich danach (Ball in der Luft) nicht noch einmal Anna
  assert.equal(a.k.pong("s2", { x: -0.9, y: 0 }).ok, true);
  assert.equal(a.letzte("s1", "pk:pong").stand.dran, 0);
  assert.equal(a.k.pong("s1", { x: 0.9, y: 0 }).still, true, "Bens Ball fliegt noch");
  a.vor(B.FLUG_MS + 10);
  assert.equal(a.k.pong("s1", { x: 0.9, y: 0 }).ok, true);
  // Ben geht weg: Anna darf allein weiterwerfen
  a.k.ort("s2", { x: 0, z: 0, r: 0 });
  a.vor(K.PONG_MS + 10);
  assert.equal(a.k.pong("s1", { x: 0.9, y: 0 }).ok, true);
});

test("Bierpong: nach dem Sieg ein neues Spiel mit späterem Stempel; wer verloren hat, fängt an", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const a = aufbau();
  a.k.ort("s1", { x: K.PONG.x + 1.9, z: K.PONG.z, r: 0 }); // Anna allein am Ende 1
  const vorher = a.letzte("s1").pong.seit;
  B.becherOrte(0).forEach(([x, y]) => {
    a.vor(K.PONG_MS + 10);
    assert.equal(a.k.pong("s1", { x, y }).treffer, true);
  });
  assert.equal(a.letzte("s1", "pk:pong").stand.sg, 1);
  a.vor(B.NEU_MS + 10);
  t.mock.timers.tick(B.NEU_MS + 10);
  const neu = a.letzte("s1", "pk:pong");
  assert.equal(neu.wurf, undefined, "der Neuaufbau kommt ohne Wurf");
  assert.equal(neu.stand.b[0].join(""), "111111");
  assert.equal(neu.stand.sg, null);
  assert.ok(neu.stand.seit > vorher, "späterer Stempel: die Seiten verwerfen den alten Stand");
  assert.equal(neu.stand.dran, 0, "Ende 0 hat verloren und fängt an");
});

// ── Airhockey: Schläge aus dem Browser ──
const A = require("../airhockey");
const DT = 1 / 30;
function hockeyTisch(selbst = true) {
  const h = A.neu();
  A.setze(h, 0, 1, selbst);
  A.setze(h, 1, 2, selbst);
  for (const s of [0, 1]) {
    A.ziel(h, s, s ? 1 : -1, 0.5);
    h.s[s].x = h.s[s].zx;
    h.s[s].y = h.s[s].zy;
  }
  return h;
}

test("Airhockey: eine Seite, die selbst schlägt, stößt am Server nicht an — ihr gemeldeter Schlag wird übernommen", () => {
  const h = hockeyTisch();
  assert.deepEqual(h.selbst, [true, true]);
  // der Puck fährt mitten durch den Schläger von Seite 0 (am Server prallt nichts)
  h.s[0].x = -0.8;
  h.s[0].y = 0;
  A.ziel(h, 0, -0.8, 0);
  h.puck = { x: -0.3, y: 0, vx: -3, vy: 0 };
  const was = [];
  for (let i = 0; i < 6; i += 1) was.push(...A.schritt(h, DT, 10_000 + i * 33));
  assert.ok(!was.includes("schlag"));
  assert.ok(h.puck.x < -0.8, "durch den Schläger hindurch");
  // jetzt meldet der Browser den Schlag von vor 100 ms: Puck bei −0,55, Tempo nach vorn
  const jetzt = 10_200;
  assert.equal(A.schlag(h, 0, { n: 1, t: jetzt - 100, p: [-0.55, 0], v: [5, 0.5] }, jetzt), true);
  assert.equal(h.hn[0], 1);
  assert.ok(h.puck.vx > 4.5 && h.puck.x > -0.55 + 0.4, `nachgerechnet bis jetzt: x ${h.puck.x.toFixed(3)}`);
  // dieselbe Nummer nicht zweimal
  assert.equal(A.schlag(h, 0, { n: 1, t: jetzt, p: [-0.5, 0], v: [5, 0] }, jetzt), false);
  const st = A.sicht(h, jetzt);
  assert.deepEqual(st.hn, [1, 0]);
  assert.equal(st.v.length, 2);
  assert.equal(st.ru, 0);
});

test("Airhockey: unplausible Schläge werden verworfen", () => {
  const h = hockeyTisch();
  h.puck = { x: -0.5, y: 0.1, vx: -2, vy: 0 };
  const j = 50_000;
  assert.equal(A.schlag(h, 0, { n: 1, t: j - 1000, p: [-0.5, 0.1], v: [3, 0] }, j), false, "zu alt");
  assert.equal(A.schlag(h, 0, { n: 1, t: j, p: [0.6, 0.1], v: [3, 0] }, j), false, "auf der fremden Hälfte");
  assert.equal(A.schlag(h, 0, { n: 1, t: j, p: [-1.4, -0.7], v: [3, 0] }, j), false, "weit weg vom Puck des Servers");
  assert.equal(A.schlag(h, 1, { n: 1, t: j, p: [-0.5, 0.1], v: [3, 0] }, j), false, "Seite 1 schlägt nicht auf Seite 0");
  assert.equal(A.schlag(h, 0, { n: 1, t: j, p: ["x", 0], v: [3, 0] }, j), false, "Unsinn");
  const alt = hockeyTisch(false);
  alt.puck = { x: -0.5, y: 0.1, vx: 0, vy: 0 };
  assert.equal(A.schlag(alt, 0, { n: 1, t: j, p: [-0.5, 0.1], v: [3, 0] }, j), false, "ohne „selbst“ rechnet der Server");
  assert.equal(A.schlag(h, 0, { n: 1, t: j, p: [-0.5, 0.1], v: [30, 0] }, j), true);
  assert.ok(Math.hypot(h.puck.vx, h.puck.vy) <= A.PUCK_MAX + 1e-9, "nie schneller als erlaubt");
});

test("Airhockey: ein Tor gegen eine Seite, die selbst schlägt, wartet kurz — ein Schlag von davor hebt es auf", () => {
  const h = hockeyTisch();
  h.puck = { x: -1.4, y: 0, vx: -8, vy: 0 };
  let j = 70_000;
  const was = [];
  for (let i = 0; i < 4 && !h.torWart; i += 1) {
    was.push(...A.schritt(h, DT, j));
    j += 33;
  }
  assert.ok(h.torWart, "das Tor wartet");
  assert.equal(h.tore[1], 0, "noch nicht gezählt");
  assert.equal(A.sicht(h, j).ru, 1, "der Puck ruht im Tor");
  const ab = h.torWart.ab;
  // Schlag von kurz vor dem Einschlag: das Tor fällt weg
  assert.equal(A.schlag(h, 0, { n: 1, t: ab - 40, p: [-1.38, 0], v: [6, 1] }, j), true);
  assert.equal(h.torWart, null);
  assert.equal(h.tore[1], 0);
  assert.ok(h.puck.vx > 0);
  // wieder ins Tor, diesmal ohne Schlag: nach der Frist zählt es
  h.puck = { x: -1.4, y: 0, vx: -8, vy: 0 };
  for (let i = 0; i < 4 && !h.torWart; i += 1) {
    A.schritt(h, DT, j);
    j += 33;
  }
  assert.ok(h.torWart);
  const spaet = h.torWart.ab + 200;
  assert.equal(A.schlag(h, 0, { n: 2, t: spaet, p: [-1.38, 0], v: [6, 1] }, spaet), false, "zu spät: nach dem Einschlag");
  const ende = [];
  j = h.torWart.bis;
  ende.push(...A.schritt(h, DT, j));
  assert.ok(ende.includes("tor1"));
  assert.equal(h.tore[1], 1);
});

test("Airhockey: an die Bande gedrückt geht der Puck nicht durch den Schläger — der Schläger weicht", () => {
  const h = hockeyTisch(false);
  const by = A.TISCH.b - A.TISCH.puck;
  h.puck = { x: -0.8, y: by - 0.02, vx: 0, vy: 0 };
  h.s[0].x = -0.8;
  h.s[0].y = by - 0.3;
  A.ziel(h, 0, -0.8, A.TISCH.b); // der Schläger will über den Puck hinweg an die Bande
  for (let i = 0; i < 30; i += 1) A.schritt(h, DT, 90_000 + i * 33);
  assert.ok(h.puck.y > h.s[0].y, `Puck bleibt zwischen Schläger und Bande (Puck ${h.puck.y.toFixed(3)}, Schläger ${h.s[0].y.toFixed(3)})`);
  assert.ok(Math.hypot(h.puck.x - h.s[0].x, h.puck.y - h.s[0].y) >= A.TISCH.puck + A.TISCH.schlaeger - 1e-6, "liegen nicht ineinander");
});

test("Airhockey am Tisch: „an“ mit selbst, Schlag geht an alle mit Absender", () => {
  const a = aufbau();
  a.k.ort("s1", { x: K.HOCKEY.x - 2, z: K.HOCKEY.z, r: 0 });
  a.k.ort("s2", { x: K.HOCKEY.x + 2, z: K.HOCKEY.z, r: 0 });
  assert.equal(a.k.hockey("s1", { art: "an", seite: 0, selbst: true }).ok, true);
  assert.equal(a.k.hockey("s2", { art: "an", seite: 1 }).ok, true);
  const code = a.letzte("s1").code;
  a.k._hockeySchritt(code, 0);
  const st = a.letzte("s2", "pk:hockey");
  assert.ok(Number.isFinite(st.ts) && Array.isArray(st.v) && Array.isArray(st.hn));
  const [px, py] = st.p;
  assert.equal(a.k.hockey("s1", { art: "schlag", n: 1, t: a.jetzt(), p: [px, py], v: [4, 0] }).ok, true);
  const nach = a.letzte("s2", "pk:hockey");
  assert.deepEqual(nach.was, ["schlag"]);
  assert.equal(nach.von, 0);
  assert.deepEqual(nach.hn, [1, 0]);
  assert.equal(a.k.hockey("s2", { art: "schlag", n: 1, t: a.jetzt(), p: [px, py], v: [-4, 0] }).still, true, "Seite 1 schlägt nicht selbst");
});

test("Airhockey: in der Pause fährt kein Schläger durch den still liegenden Puck", () => {
  const h = hockeyTisch(false);
  h.puck = { x: -0.48, y: 0, vx: 0, vy: 0 };
  h.pauseBis = 200_000;
  h.s[0].x = -1.2;
  h.s[0].y = 0;
  A.ziel(h, 0, -0.15, 0); // mitten durch den Puck nach vorn
  for (let i = 0; i < 20; i += 1) A.schritt(h, DT, 190_000 + i * 33);
  assert.ok(h.s[0].x < h.puck.x, "bleibt hinter dem Puck");
  assert.ok(Math.hypot(h.puck.x - h.s[0].x, h.puck.y - h.s[0].y) >= A.TISCH.puck + A.TISCH.schlaeger - 1e-9);
  assert.deepEqual([h.puck.x, h.puck.vx], [-0.48, 0], "der Puck liegt still");
});
