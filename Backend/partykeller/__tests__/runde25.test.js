// Runde 25 (25.11.2026): Gogo-Käfige, Ebenen (Treppe, VIP-Empore, Dachterrasse), Konfetti von oben, Bar auf dem Dach.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const A = require("../aussen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const wer = (name) => {
    k.profil("s1", {});
    return letzte("s1").leute.find((p) => p.name === name);
  };
  return { k, sent, letzte, wer, vor: (ms) => { t += ms; } };
}

test("Gogo-Käfige: Stange Nr. 3 und 4 neben der Bühne — eine Person je Käfig, heraus stellt davor, Scheine gibt es dort nicht", () => {
  const { k, wer } = aufbau();
  const [rechts, links] = A.KAEFIGE;
  assert.ok(rechts.x > 0 && links.x < 0 && rechts.z === links.z);
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.stange("s1", { an: true, nr: 3 }).ok, false, "zu weit weg");
  k.ort("s1", { x: rechts.x - 1.5, z: rechts.z + 1.5, r: 0 });
  k.ort("s2", { x: rechts.x - 2, z: rechts.z + 2, r: 0 });
  assert.equal(k.stange("s1", { an: true, nr: 3 }).ok, true);
  assert.deepEqual([wer("Anna").stange, wer("Anna").ort.x, wer("Anna").ort.z], [3, rechts.x, rechts.z]);
  assert.equal(k.stange("s2", { an: true, nr: 3 }).ok, false, "besetzt");
  assert.equal(k.geld("s2", { nr: 3 }).ok, false, "Scheine nur an den Stangen");
  assert.equal(k.stange("s1", { an: false }).ok, true);
  assert.deepEqual([wer("Anna").stange, wer("Anna").ort.x, wer("Anna").ort.z], [false, rechts.x, Math.round((rechts.z + 2.9) * 100) / 100], "unten vor der Treppe");
});

test("Ebenen: Treppe und Empore nur mit Pass oder als Betreiber, das Dach für alle; die Stelle bleibt in der Fläche der Ebene", () => {
  const { k, wer } = aufbau();
  assert.deepEqual([A.ebeneErlaubt(2, false), A.ebeneErlaubt(2, true), A.ebeneErlaubt(1, true), A.ebeneErlaubt(3, false), A.ebeneErlaubt(7, true), A.ebeneErlaubt(undefined, true)], [0, 2, 1, 3, 0, 0]);
  // Anna ist Betreiberin: sie steht oben
  k.ort("s1", { x: 16, z: -2, r: 0, e: 2 });
  assert.deepEqual([wer("Anna").ort.e, wer("Anna").ort.x, wer("Anna").ort.z], [2, 16, -2]);
  // (x 10 statt 5: seit 27.11.2026 liegt die gläserne VIP-Tanzfläche bei x ±3,1 — x 5 wäre näher an ihr)
  k.ort("s1", { x: 10, z: -2, r: 0, e: 2 });
  assert.equal(wer("Anna").ort.x, A.OBEN[2][0].x0, "über das Geländer geht es nicht");
  // auf die gläserne VIP-Tanzfläche (über den Pfad von der Brücke) — an ihrem Rand ist Schluss
  k.ort("s1", { x: 0, z: 6.5, r: 0, e: 2 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [0, 6.5]);
  k.ort("s1", { x: 0, z: 3, r: 0, e: 2 });
  assert.equal(wer("Anna").ort.z, 4.8);
  // drüben über den Sofas liegt die zweite VIP-Fläche, dazwischen die Brücke über den Eingang
  k.ort("s1", { x: -17, z: 2, r: 0, e: 2 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [-17, 2]);
  k.ort("s1", { x: 0, z: 12, r: 0, e: 2 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [0, 12]);
  // Ben hat keinen Pass: für alle anderen steht er unten
  k.ort("s2", { x: 16, z: -2, r: 0, e: 2 });
  assert.equal(wer("Ben").ort.e, undefined);
  // aufs Dach darf jeder
  k.ort("s2", { x: 0, z: 9, r: 0, e: 3 });
  assert.deepEqual([wer("Ben").ort.e, wer("Ben").ort.x, wer("Ben").ort.z], [3, 0, 9]);
  k.ort("s2", { x: 0, z: -9, r: 0, e: 3 });
  assert.equal(wer("Ben").ort.z, A.OBEN[3].z0, "nicht über die Luke");
  // wieder unten: keine Ebene mehr
  k.ort("s2", { x: 0, z: 0, r: 0 });
  assert.equal(wer("Ben").ort.e, undefined);
  // Treppe und Empore hängen zusammen (der Absatz überlappt)
  const absatz = A.OBEN[2][1];
  assert.ok(A.OBEN[1].z0 < absatz.z1 && A.OBEN[1].x0 >= absatz.x0 && A.OBEN[1].x1 <= absatz.x1);
});

test("Konfetti von der Empore: nur von oben, nicht im Dauerfeuer", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s1", { x: 16, z: -2, r: 0 });
  assert.equal(k.konfetti("s1").ok, false, "unten nicht");
  k.ort("s1", { x: 14.2, z: -2, r: 0, e: 2 });
  assert.equal(k.konfetti("s1").ok, true);
  assert.deepEqual(letzte("s2", "pk:konfetti"), { id: 1 });
  assert.equal(k.konfetti("s1").still, true);
  vor(K.DING_MS + 10);
  assert.equal(k.konfetti("s1").still, undefined);
});

test("Bar auf dem Dach: dort bekommt man ein Glas; daneben auf dem Dach nicht", () => {
  const { k } = aufbau();
  k.ort("s2", { x: 5, z: 8, r: 0, e: 3 });
  assert.equal(k.trinken("s2", { art: "bier" }).ok, false);
  k.ort("s2", { x: A.BAR2.x, z: A.BAR2.z, r: 0, e: 3 });
  assert.equal(k.trinken("s2", { art: "bier" }).ok, true);
});

test("Bar in der Karaoke-Lobby (Runde 55): vor dem Tresen bekommt man ein Glas; weiter weg in der Lobby nicht; die Lobby reicht bis z 19,1", () => {
  const { k } = aufbau();
  // mit dem Aufzug hinunter ist man auf Ebene 4 — hier direkt gesetzt
  k.ort("s2", { x: -3, z: 12, r: 0, e: 4 });
  assert.equal(k.trinken("s2", { art: "bier" }).ok, false, "zu weit weg");
  k.ort("s2", { x: A.BAR3.x, z: A.BAR3.z, r: 0, e: 4 });
  assert.equal(k.trinken("s2", { art: "bier" }).ok, true);
  // dieselbe Stelle auf einer anderen Ebene zählt nicht als Bar
  const lobby = A.OBEN[4][0];
  assert.equal(lobby.z1, 19.1);
  assert.ok(A.BAR3.z > lobby.z0 && A.BAR3.z < lobby.z1, "die Stelle vor der Bar liegt in der Lobby");
});
