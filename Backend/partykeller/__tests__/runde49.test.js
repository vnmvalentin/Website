// Partykeller, Runde 49 (28.11.2026): hinsetzen und hinlegen, wo man ist; die Achterbahn dauert jetzt 165,1 s bis zum
// Sinken (Weltraum und Unterwasser ohne Bremsen).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function keller() {
  let jetzt = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => jetzt, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.ort("s1", { x: 2, z: 3, r: 0 });
  k.ort("s2", { x: -2, z: 3, r: 0 });
  /** Wie Ben Anna gerade sieht (letzter Stand des Kellers an s2) */
  const anna = () => sent.filter((m) => m.ev === "pk:keller" && m.id === "s2").pop()?.data.leute.find((p) => p.name === "Anna");
  return { k, sent, anna, vor: (ms) => (jetzt += ms) };
}

test("Hinsetzen und hinlegen: alle sehen es; aufstehen geht mit null", () => {
  const { k, anna } = keller();
  assert.equal(k.haltung("s1", { art: "sitzt" }).ok, true);
  assert.equal(anna().haltung, "sitzt");
  assert.equal(k.haltung("s1", { art: "liegt" }).ok, true);
  assert.equal(anna().haltung, "liegt");
  assert.equal(k.haltung("s1", { art: null }).ok, true);
  assert.equal(anna().haltung, null);
  assert.equal(k.haltung("s1", { art: "kopfstand" }).ok, false);
  assert.deepEqual(K.HALTUNGEN, ["sitzt", "liegt"]);
});

test("Wer losläuft, steht auf — umsehen und kleine Korrekturen gehen im Sitzen", () => {
  const { k, anna } = keller();
  assert.equal(k.haltung("s1", { art: "sitzt" }).ok, true);
  k.ort("s1", { x: 2, z: 3, r: 1.2 });
  k.ort("s1", { x: 2.1, z: 3.1, r: 1.4 });
  assert.equal(anna().haltung, "sitzt");
  k.ort("s1", { x: 4, z: 3, r: 1.4 });
  assert.equal(anna().haltung, null);
});

test("Wer tanzt, steht auf; wer sich hinsetzt, hört auf zu tanzen", () => {
  const { k, anna, vor } = keller();
  assert.equal(k.geste("s1", { tanz: "groove" }).ok, true);
  vor(2000);
  assert.equal(k.haltung("s1", { art: "liegt" }).ok, true);
  assert.equal(anna().haltung, "liegt");
  assert.equal(anna().tanz, null);
  vor(2000);
  assert.equal(k.geste("s1", { tanz: "groove" }).ok, true);
  assert.equal(anna().haltung, null);
});

test("Nur wer frei steht: nicht auf dem Sofa; wer sich aufs Sofa setzt, sitzt nicht mehr am Boden", () => {
  const { k, anna } = keller();
  assert.equal(k.haltung("s1", { art: "sitzt" }).ok, true);
  // ein Sofa in der Nähe (Platz 0 der ersten Sitzecke)
  const sofa = sofaOrt();
  k.ort("s1", { x: sofa.x, z: sofa.z, r: 0 });
  assert.equal(k.sitzen("s1", { platz: 0 }).ok, true);
  assert.equal(anna().haltung, null);
  assert.equal(anna().sitz, 0);
  const r = k.haltung("s1", { art: "liegt" });
  assert.equal(r.ok, false);
  assert.match(r.error, /frei stehen/);
});

/** Ort von Sofaplatz 0 — gesucht mit einem zweiten Keller: wer sich setzt, steht danach dort */
function sofaOrt() {
  const sent = [];
  const k2 = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => 1, random: () => 0.5 });
  k2.erstellen("x", { name: "X", token: "token-x-abcdef" });
  k2.ort("x", { x: -12, z: -6.6, r: 0 });
  for (let x = -16; x <= 16; x += 0.5) {
    for (const z of [-6.6, -0.4, 5.8]) {
      k2.ort("x", { x, z, r: 0 });
      if (k2.sitzen("x", { platz: 0 }).ok) {
        const ich = sent.filter((m) => m.ev === "pk:keller").pop().data.leute[0];
        return { x: ich.ort.x, z: ich.ort.z };
      }
    }
  }
  return assert.fail("kein Sofa gefunden");
}

test("Achterbahn: der Server rechnet mit 165,1 s bis zum Sinken (Frontend achterbahn.js bahnDauer)", () => {
  assert.equal(K.BAHN_RUNTER_MS, 165090);
});
