// Kippboden (26.11.2026): Event für Betreiber, Pass und VIP am Pult. party.flug mit kipp (Zufallszahl) und fester
// Dauer KIPP_MS; solange es läuft, gehen andere Flüge nicht — Käfige bleiben offen, Sprünge sind nicht „leicht“.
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

test("Kippboden: nur Betreiber, Pass oder VIP am Pult — dann party.flug mit kipp und fester Dauer", () => {
  const { k, room, jetzt } = aufbau();
  assert.equal(k.event("s2", { art: "kippen" }).ok, false, "Gast ohne Pass");
  assert.equal(k.event("s3", { art: "kippen" }).ok, false, "VIP, aber nicht am Pult");
  room.party.dj = 3;
  const r = k.event("s3", { art: "kippen" });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(room.party.flug, { ab: jetzt(), runter: jetzt() + K.KIPP_MS - P.FLUG_ENDE_MS, unten: false, kipp: 500 });
  assert.equal(P.sicht(room.party, room.leute).flug.kipp, 500, "der Browser bekommt die Zufallszahl für das Muster");
  assert.equal(k.event("s1", { art: "kippen" }).error, "Die Tanzfläche kippt schon.");
});

test("Kippboden: sperrt Dach auf, Landen, Abfahrt und Achterbahn — nach KIPP_MS geht alles wieder", () => {
  const { k, room, vor } = aufbau();
  room.party.dj = 1;
  assert.equal(k.event("s1", { art: "kippen" }).ok, true);
  assert.match(k.event("s1", { art: "abfahrt" }).error, /unten/);
  assert.match(k.event("s1", { art: "achterbahn" }).error, /Platz/);
  assert.match(k.party("s1", { art: "landen" }).error || "", /von selbst/);
  assert.equal(k.party("s1", { art: "video", url: "K4DyBUG242c", titel: "Testlied" }).ok, true);
  assert.match(k.party("s1", { art: "flug" }).error || "", /kippt/);
  vor(K.KIPP_MS - 10);
  assert.equal(k.event("s1", { art: "achterbahn" }).ok, false, "kurz vor dem Ende noch nicht");
  vor(20);
  assert.equal(k.event("s1", { art: "achterbahn" }).ok, true, "danach wieder frei");
});

test("Kippboden: Käfige bleiben offen und fliegen nicht mit; Sprünge sind nicht leicht", () => {
  const { k, sent, room, vor } = aufbau();
  assert.equal(k.event("s1", { art: "kippen" }).ok, true);
  vor(12000);
  const kf = A.KAEFIGE[0];
  k.ort("s2", { x: kf.x, z: kf.z + 1, r: 0 });
  assert.equal(k.stange("s2", { nr: 3, an: true }).ok, true, "in den Käfig während des Kippens");
  assert.equal(k.stange("s2", { an: false }).ok, true, "und wieder heraus");
  sent.length = 0;
  k.sprung("s2", { leicht: true });
  assert.equal(sent.find((m) => m.ev === "pk:sprung" && m.id === "s1")?.data.leicht, false);
  assert.ok(room.party.flug.kipp);
});
