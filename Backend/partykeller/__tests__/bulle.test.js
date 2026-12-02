// Mechanischer Bulle (Runde 37): nur nah an der Matte, nur einer; die Zeit misst der Server; die besten fünf stehen an
// der Tafel; abgeworfen landet man auf der Matte; wer die Verbindung verliert, sitzt nicht mehr oben.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.25 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" }, { vip: true }); // (der Spaßraum ist seit Runde 39 nur mit Pass)
  const room = k._rooms.get(code);
  const p = (id) => room.leute.find((q) => q.id === id);
  return { k, sent, room, p, vor: (ms) => { t += ms; } };
}
const B = K.BULLE;

test("Bulle: aufsitzen nur an der Matte und nur einer; Ort fest, solange man oben ist", () => {
  const { k, sent, p } = aufbau();
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.bulle("s1", { an: true }).ok, false, "im Saal zu weit weg");
  k.ort("s1", { x: B.x + 2, z: B.z, r: 0 });
  const r = k.bulle("s1", { an: true });
  assert.equal(r.ok, true);
  assert.equal(r.seed, 250);
  assert.deepEqual([p(1).ort.x, p(1).ort.z], [B.x, B.z]);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "bulle").length, 2);
  k.ort("s2", { x: B.x - 2, z: B.z, r: 0 });
  assert.match(k.bulle("s2", { an: true }).error, /Anna/);
  k.ort("s1", { x: B.x + 1, z: B.z + 1, r: 0 });
  assert.equal(p(1).ort.x, B.x, "oben bleibt man oben");
});

test("Bulle: der Server misst die Zeit, Bestenliste mit fünf Plätzen, Landung auf der Matte", () => {
  const { k, room, p, vor } = aufbau();
  k.ort("s1", { x: B.x + 1, z: B.z, r: 0 });
  k.bulle("s1", { an: true });
  vor(12340);
  const ab = k.bulle("s1", { an: false, r: Math.PI / 2, sek: 999 });
  assert.equal(ab.sek, 12.3, "die eigene Angabe zählt nicht");
  assert.ok(Math.abs(p(1).ort.x - (B.x + B.matte - 0.4)) < 0.02 && Math.abs(p(1).ort.z - B.z) < 0.02, JSON.stringify(p(1).ort));
  assert.deepEqual(room.bulleBest, [{ name: "Anna", sek: 12.3 }]);
  // sechs weitere Ritte: nur die besten fünf bleiben, die längste zuerst
  for (const ms of [5000, 20000, 1000, 8000, 30000, 2000]) {
    k.ort("s2", { x: B.x - 1, z: B.z, r: 0 });
    k.bulle("s2", { an: true });
    vor(ms);
    k.bulle("s2", { an: false, r: 0 });
  }
  assert.deepEqual(room.bulleBest.map((e) => e.sek), [30, 20, 12.3, 8, 5]);
});

test("Bulle: wer die Verbindung verliert, sitzt nicht mehr oben (ohne Wertung)", () => {
  const { k, room, p } = aufbau();
  k.ort("s2", { x: B.x + 1, z: B.z, r: 0 });
  k.bulle("s2", { an: true });
  k.trennen("s2");
  assert.equal(p(2).bulle, null);
  assert.deepEqual(room.bulleBest || [], []);
});
