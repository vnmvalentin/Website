// Runde 74 (3.12.2026): das Abzeichen des Betreibers am Namensschild (Platz „abzeichen“: 0 = rot, 1 = Schatten) —
// tragen kann es nur der Betreiber; wer sich umzieht, dessen Sachen gehen mit pk:status an alle anderen.
// Ausführen: node tools/test.js partykeller (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, TEILE, sauberTeile } = require("../keller");

function aufbau() {
  const sent = [];
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => 1_000_000, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abzeichen" });
  k.beitreten("s3", { code, name: "Chef", token: "token-3-abzeichen" }, { admin: true });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code };
}

test("Abzeichen: ein Stück (Schatten), nur für den Betreiber", () => {
  assert.equal(TEILE.abzeichen, 1);
  assert.equal(sauberTeile({ abzeichen: 1 }, true).abzeichen, 1);
  assert.equal(sauberTeile({ abzeichen: 1 }, false).abzeichen, 0, "ohne Anmeldung als Betreiber nicht");
  assert.equal(sauberTeile({ abzeichen: 1 }, false, true).abzeichen, 0, "auch nicht mit VIP-Pass");
  assert.equal(sauberTeile({ abzeichen: 2 }, true).abzeichen, 0, "nur die Stücke, die es gibt");
});

test("Der Betreiber wechselt auf Schatten: Anna bekommt es mit pk:status; Anna selbst kann es nicht tragen", () => {
  const { k, letzte, sent } = aufbau();
  const chefId = letzte("s1").leute.find((p) => p.name === "Chef").id;
  k.status("s3", { teile: { abzeichen: 1, namensfarbe: 6 } });
  const s = letzte("s1", "pk:status");
  assert.equal(s.id, chefId);
  assert.equal(s.teile.abzeichen, 1);
  assert.equal(s.teile.namensfarbe, 6, "der Betreiber trägt jeden Effekt");
  // (an sich selbst schickt der Server pk:status nicht — die Seite nimmt dafür den eigenen Satz: teile.js teileFuerSchild)
  assert.ok(!sent.some((m) => m.id === "s3" && m.ev === "pk:status" && m.data.id === chefId));
  // (mit einer Mütze dazu: ändert sich nach der Prüfung nichts, schickt der Server gar nichts)
  k.status("s1", { teile: { abzeichen: 1, kopf: 1 } });
  assert.equal(letzte("s3", "pk:status").teile.kopf, 1);
  assert.equal(letzte("s3", "pk:status").teile.abzeichen, 0);
});
