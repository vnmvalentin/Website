// Achterbahn (27.11.2026): Event für Betreiber, Pass und VIP am Pult. party.flug mit bahn: true und festem Sinken;
// solange sie fährt, gehen „Dach auf“, Landen, Abfahrt, Razzia und Security nicht.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const P = require("../party");
const A = require("../aussen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cleo", token: "token-3-abcdef" }, { vip: true });
  const room = k._rooms.get(code);
  return { k, sent, room, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Achterbahn: nur Betreiber, Pass oder VIP am Pult — dann party.flug mit bahn und festem Sinken", () => {
  const { k, room, jetzt } = aufbau();
  assert.equal(k.event("s2", { art: "achterbahn" }).ok, false, "Gast ohne Pass");
  assert.equal(k.event("s3", { art: "achterbahn" }).ok, false, "VIP, aber nicht am Pult");
  room.party.dj = 3;
  const r = k.event("s3", { art: "achterbahn" });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(room.party.flug, { ab: jetzt(), runter: jetzt() + K.BAHN_RUNTER_MS, unten: false, bahn: true });
  assert.equal(P.sicht(room.party, room.leute).flug.bahn, true, "der Browser erfährt, dass es die Bahn ist");
  assert.equal(k.event("s1", { art: "achterbahn" }).error, "Die Achterbahn ist schon unterwegs.");
});

test("Achterbahn: sperrt Dach auf, Landen, Abfahrt, Razzia und Security — danach geht alles wieder", () => {
  const { k, room, vor } = aufbau();
  room.party.dj = 1; // Landen darf nur der DJ
  assert.equal(k.event("s1", { art: "achterbahn" }).ok, true);
  assert.match(k.event("s1", { art: "abfahrt" }).error, /Achterbahn/);
  assert.match(k.event("s1", { art: "razzia" }).error, /Achterbahn/);
  assert.match(k.party("s1", { art: "landen" }).error || "", /Achterbahn/);
  assert.equal(k.party("s1", { art: "video", url: "K4DyBUG242c", titel: "Testlied" }).ok, true);
  assert.match(k.party("s1", { art: "flug" }).error || "", /Achterbahn/, "kein „Dach auf“ während der Fahrt");
  k.ort("s2", { x: 3, z: 6, r: 0 });
  assert.match(k.security("s1", { person: 2 }).error, /Achterbahn/);
  // Ende: Sinken + Zeit, bis die Luke zu ist
  vor(K.BAHN_RUNTER_MS + P.FLUG_ENDE_MS + 10);
  assert.equal(k.event("s1", { art: "abfahrt" }).ok, true, "nach der Fahrt wieder frei");
  assert.equal(room.party.flug.bahn, undefined);
  assert.equal(k.event("s1", { art: "achterbahn" }).ok, false, "nicht während der Abfahrt");
});

test("Achterbahn: nicht während der Razzia; Käfige bleiben während der Fahrt offen", () => {
  const { k, room, vor } = aufbau();
  assert.equal(k.event("s1", { art: "razzia" }).ok, true);
  assert.equal(k.event("s1", { art: "achterbahn" }).error, "Nicht während der Razzia.");
  vor(K.RAZZIA_MS + 10);
  assert.equal(k.event("s1", { art: "achterbahn" }).ok, true);
  // Käfig: hinein und — anders als bei „Dach auf“ — auch während der Fahrt wieder heraus (er fährt nicht mit)
  vor(9000);
  assert.equal(room.party.flug.bahn, true);
  const kf = A.KAEFIGE[0];
  k.ort("s2", { x: kf.x, z: kf.z + 1, r: 0 });
  assert.equal(k.stange("s2", { nr: 3, an: true }).ok, true, "in den Käfig während der Fahrt");
  assert.equal(k.stange("s2", { an: false }).ok, true, "und wieder heraus");
});
