// Partykeller, Runde 9 (Liste nach dem ersten Anspielen): Anstoßen, Flaschendrehen, lila Leuchtstab.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let wert = 0.5;
  let fest = false;
  let saat = 9;
  const zufall = () => {
    if (fest) return wert;
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  fest = true; // erst jetzt: ein fester Zufall hätte zwei Säle mit demselben Code gebaut
  const letzte = (id, ev) => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const glas = (s) => {
    k.ort(s, { x: K.BAR_ZONE.x0 + 1, z: 0, r: 0 });
    t += K.TRINK_MS;
    assert.equal(k.trinken(s, { art: "bier" }).ok, true);
  };
  return { k, sent, letzte, glas, vor: (ms) => { t += ms; }, setze: (w) => { wert = w; } };
}

test("Anstoßen: beide brauchen ein Glas und müssen nah beieinander stehen; alle sehen es", () => {
  const { k, sent, letzte, glas, vor } = aufbau();
  assert.equal(k.anstossen("s1", { person: 2 }).ok, false, "ohne Glas");
  glas("s1");
  assert.equal(k.anstossen("s1", { person: 2 }).ok, false, "der andere hat keins");
  assert.equal(k.anstossen("s1", { person: 1 }).ok, false, "nicht mit sich selbst");
  glas("s2");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.ort("s2", { x: 9, z: 0, r: 0 });
  assert.equal(k.anstossen("s1", { person: 2 }).ok, false, "zu weit weg");
  k.ort("s2", { x: 1.5, z: 0, r: 0 });
  sent.length = 0;
  assert.equal(k.anstossen("s1", { person: 2 }).ok, true);
  assert.deepEqual([letzte("s3", "pk:anstossen").a, letzte("s3", "pk:anstossen").b], [1, 2]);
  assert.equal(sent.filter((m) => m.ev === "pk:anstossen").length, 3, "an alle drei");
  assert.equal(k.anstossen("s2", { person: 1 }).still, true, "nicht im Dauerfeuer");
  vor(K.ANSTOSS_MS);
  assert.equal(k.anstossen("s2", { person: 1 }).still, undefined);
});

test("Flaschendrehen: nur im Sitzen; die Flasche bleibt bei jemandem aus der eigenen Sitzecke stehen", () => {
  const { k, sent, letzte, vor, setze } = aufbau();
  assert.equal(k.flasche("s1").ok, false, "im Stehen nicht");
  const hin = (s, platz) => {
    k.ort(s, { x: K.SITZE[platz].x + 1, z: K.SITZE[platz].z, r: 0 });
    assert.equal(k.sitzen(s, { platz }).ok, true);
  };
  hin("s1", 0);
  hin("s2", 3);
  hin("s3", 6); // andere Ecke
  setze(0.99);
  sent.length = 0;
  assert.equal(k.flasche("s1").ok, true);
  const d = letzte("s3", "pk:flasche");
  assert.equal(d.ecke, 0);
  assert.deepEqual([d.wer, d.sitz, d.von], [2, 3, 1], "der Zufall wählt unter denen, die in der Ecke sitzen");
  assert.ok(d.runden >= 3);
  assert.equal(k.flasche("s2").still, true, "solange sie dreht, nicht noch einmal");
  assert.equal(k.flasche("s3").still, undefined, "die Flasche der anderen Ecke dreht für sich");
  assert.equal(letzte("s1", "pk:flasche").ecke, 1);
  vor(K.FLASCHE_MS + K.FLASCHE_PAUSE_MS);
  setze(0);
  assert.equal(k.flasche("s2").still, undefined);
  assert.equal(letzte("s1", "pk:flasche").wer, 1);
});

test("Lila Leuchtstab: die neunte Farbe", () => {
  const { k, letzte } = aufbau();
  assert.equal(K.STAB_MAX, 9);
  k.status("s1", { stab: 9 });
  assert.equal(letzte("s2", "pk:status").stab, 9);
});
