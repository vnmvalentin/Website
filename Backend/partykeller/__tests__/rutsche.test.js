// Rutsche (Runde 37): nur von der Dachterrasse nah am Start; während der Fahrt bleibt der Ort fest, danach steht man
// im Pool (Ebene 0) — auch wenn der eigene Browser nichts mehr meldet.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

test("Rutsche: oben am Start los, unterwegs fest, danach im Pool", (ctx) => {
  ctx.mock.timers.enable({ apis: ["setTimeout"] });
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const anna = () => k._rooms.get(code).leute.find((p) => p.id === 1);
  // unten im Saal: nein
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.rutsche("s1").ok, false);
  // auf der Dachterrasse, aber weit weg vom Start: nein
  k.ort("s1", { x: 12, z: 9, r: 0, e: 3 });
  assert.equal(k.rutsche("s1").ok, false);
  // am Start: los — alle erfahren es
  k.ort("s1", { x: K.RUTSCHE.start.x + 0.5, z: K.RUTSCHE.start.z + 0.3, r: 0, e: 3 });
  const r = k.rutsche("s1");
  assert.equal(r.ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "rutsche" && m.data.id === 1).length, 2);
  // unterwegs meldet der Browser andere Orte: sie zählen nicht
  t += 3000;
  k.ort("s1", { x: 5, z: 5, r: 0, e: 3 });
  assert.deepEqual([anna().ort.x, anna().ort.e], [K.RUTSCHE.start.x, 3]);
  // nach der Fahrt (der Zeitgeber des Servers): im Pool, unten
  ctx.mock.timers.tick(K.RUTSCHE.ms + 10);
  t += K.RUTSCHE.ms;
  assert.deepEqual([anna().ort.x, anna().ort.z, anna().ort.e], [K.RUTSCHE.landung.x, K.RUTSCHE.landung.z, 0]);
  // jetzt läuft man wieder
  k.ort("s1", { x: -36, z: 6.5, r: 0 });
  assert.equal(anna().ort.x, -36);
});
