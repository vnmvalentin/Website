// Runde 15 (25.11.2026): Springen und die Rechte des Betreibers der Seite (Admin) im Partykeller.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, SPRUNG_MS, TEILE } = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 11;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  // Anna öffnet, Ben kommt dazu, Chef ist der Betreiber (die Anmeldung steckt im dritten Argument, nie in den Daten)
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Chef", token: "token-3-abcdef", admin: true }, { admin: true });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const idVon = (name) => letzte("s1").leute.find((p) => p.name === name).id;
  return { k, sent, letzte, idVon, code, vor: (ms) => { t += ms; } };
}

test("Betreiber: nur die Anmeldung hinter dem Socket zählt, alle sehen das Kennzeichen", () => {
  const { k, letzte, code } = aufbau();
  assert.equal(letzte("s3").admin, true);
  assert.equal(letzte("s1").admin, false);
  assert.deepEqual(letzte("s1").leute.map((p) => p.admin), [false, false, true]);
  // wer „admin“ nur in die Daten schreibt, ist keiner
  k.beitreten("s4", { code, name: "Dora", token: "token-4-abcdef", admin: true });
  assert.equal(letzte("s4").admin, false);
});

test("Betreiber-Kleidung: nur der Betreiber kann sie tragen", () => {
  const { k, letzte, idVon } = aufbau();
  assert.ok(TEILE.chef >= 1);
  k.status("s2", { teile: { chef: 1, kopf: 1 } });
  assert.equal(letzte("s1", "pk:status").teile.chef, 0);
  assert.equal(letzte("s1", "pk:status").teile.kopf, 1);
  k.status("s3", { teile: { chef: 2 } });
  const s = letzte("s1", "pk:status");
  assert.equal(s.id, idVon("Chef"));
  assert.equal(s.teile.chef, 2);
});

test("Betreiber-Kleidung fällt weg, wenn dieselbe Figur ohne Anmeldung wiederkommt", () => {
  const { k, letzte, code, idVon } = aufbau();
  k.status("s3", { teile: { chef: 1 } });
  k.trennen("s3");
  k.beitreten("s9", { code, name: "Chef", token: "token-3-abcdef" });
  const chef = letzte("s1").leute.find((p) => p.id === idVon("Chef"));
  assert.equal(chef.admin, false);
  assert.equal(chef.teile.chef, 0);
});

test("Betreiber wirft hinaus, ohne Gastgeber zu sein — ihn selbst wirft niemand hinaus", () => {
  const { k, sent, letzte, idVon } = aufbau();
  assert.equal(k.kicken("s1", { person: idVon("Chef") }).ok, false, "auch der Gastgeber nicht");
  assert.equal(k.kicken("s2", { person: idVon("Anna") }).ok, false, "ein Gast wirft niemanden hinaus");
  assert.equal(k.kicken("s3", { person: idVon("Ben") }).ok, true);
  assert.ok(sent.some((m) => m.id === "s2" && m.ev === "pk:rausgeworfen"));
  assert.deepEqual(letzte("s1").leute.map((p) => p.name), ["Anna", "Chef"]);
});

test("Betreiber nimmt den DJ vom Pult; danach ist das Pult frei", () => {
  const { k, letzte, idVon } = aufbau();
  assert.equal(k.admin("s3", { art: "pult" }).ok, false, "niemand am Pult");
  assert.equal(k.party("s2", { art: "dj" }).ok, true);
  assert.equal(letzte("s1", "pk:party").dj, idVon("Ben"));
  assert.equal(k.admin("s1", { art: "pult" }).ok, false, "der Gastgeber darf das nicht");
  assert.equal(letzte("s1", "pk:party").dj, idVon("Ben"));
  assert.equal(k.admin("s3", { art: "pult" }).ok, true);
  assert.equal(letzte("s1", "pk:party").dj, null);
  assert.match(letzte("s2", "pk:hinweis").text, /Ben wurde vom Pult genommen/);
  // der Nächste kann sich anmelden
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
});

test("Betreiber wischt die Kritzelwand leer", () => {
  const { k, letzte } = aufbau();
  const room = [...k._rooms.values()][0];
  room.kritzel.push({ farbe: 0, punkte: [[0.1, 0.1], [0.2, 0.2]] });
  assert.equal(k.admin("s2", { art: "kritzel" }).ok, false);
  assert.equal(room.kritzel.length, 1);
  assert.equal(k.admin("s3", { art: "kritzel" }).ok, true);
  assert.deepEqual(letzte("s1").kritzel, []);
});

test("Springen: die anderen erfahren es, nicht im Dauerfeuer, nicht im Sitzen", () => {
  const { k, sent, letzte, idVon, vor } = aufbau();
  const zahl = () => sent.filter((m) => m.ev === "pk:sprung").length;
  assert.equal(k.sprung("s2", {}).ok, true);
  assert.deepEqual(letzte("s1", "pk:sprung"), { id: idVon("Ben"), leicht: false });
  assert.equal(sent.some((m) => m.id === "s2" && m.ev === "pk:sprung"), false, "nicht an einen selbst");
  const nach1 = zahl();
  assert.equal(k.sprung("s2", {}).still, true);
  assert.equal(zahl(), nach1);
  vor(SPRUNG_MS + 1);
  k.sprung("s2", {});
  assert.ok(zahl() > nach1);
  // im Sitzen springt niemand
  const room = [...k._rooms.values()][0];
  room.leute[1].sitz = 0;
  vor(SPRUNG_MS + 1);
  assert.equal(k.sprung("s2", {}).ok, false);
});

test("Springen mit wenig Schwerkraft: nur, solange die Tanzfläche schwebt", () => {
  const { k, letzte, vor } = aufbau();
  k.sprung("s2", { leicht: true });
  assert.equal(letzte("s1", "pk:sprung").leicht, false, "im Saal gibt es das nicht");
  // Dach auf: Lied starten, abheben
  k.party("s1", { art: "dj" });
  assert.equal(k.party("s1", { art: "video", url: "https://youtu.be/K4DyBUG242c" }).ok, true);
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  vor(3000);
  k.sprung("s2", { leicht: true });
  assert.equal(letzte("s1", "pk:sprung").leicht, false, "vor dem Abheben noch nicht");
  vor(15000);
  k.sprung("s2", { leicht: true });
  assert.equal(letzte("s1", "pk:sprung").leicht, true);
  k.sprung("s3", {});
  assert.equal(letzte("s1", "pk:sprung").leicht, false, "wer es nicht verlangt, springt normal");
});
