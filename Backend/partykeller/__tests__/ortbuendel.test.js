// Partykeller (26.11.2026, Leistung): Positionen gesammelt senden (createKeller({ ortBuendelMs })).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller } = require("../keller");

const warte = (ms) => new Promise((r) => setTimeout(r, ms));

function aufbau(ortBuendelMs) {
  const sent = [];
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => 1_000_000, random: () => 0.37, ortBuendelMs });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  sent.length = 0;
  return { k, sent, orte: (id) => sent.filter((m) => m.id === id && (m.ev === "pk:ort" || m.ev === "pk:orte")) };
}

test("Gesammelt: erst nach der Wartezeit, je Empfänger eine Nachricht, je Person nur die letzte Stelle, nie die eigene", async () => {
  const { k, sent, orte } = aufbau(30);
  k.ort("s1", { x: 1, z: 1, r: 0 });
  k.ort("s1", { x: 2, z: 1, r: 0 });
  k.ort("s1", { x: 3, z: 1, r: 0 });
  k.ort("s2", { x: -4, z: 2, r: 1 });
  assert.equal(sent.filter((m) => m.ev === "pk:ort" || m.ev === "pk:orte").length, 0, "noch nichts verschickt");
  await warte(70);
  // Cy bekommt beide in einer Nachricht; Anna nur Ben, Ben nur Anna (einzeln als pk:ort)
  const c = orte("s3");
  assert.equal(c.length, 1);
  assert.equal(c[0].ev, "pk:orte");
  assert.deepEqual(c[0].data.map((o) => [o.id, o.x]).sort((a, b) => a[0] - b[0]), [[1, 3], [2, -4]]);
  assert.deepEqual(orte("s1").map((m) => [m.ev, m.data.x]), [["pk:ort", -4]]);
  assert.deepEqual(orte("s2").map((m) => [m.ev, m.data.x]), [["pk:ort", 3]]);
  // danach ist der Puffer leer: ohne neue Schritte kommt nichts mehr
  sent.length = 0;
  await warte(70);
  assert.equal(sent.length, 0);
});

test("Ohne Wartezeit (Vorgabe, so rechnen die übrigen Tests): sofort einzeln wie bisher", () => {
  const { k, orte } = aufbau(0);
  k.ort("s1", { x: 2, z: 1, r: 0 });
  assert.deepEqual(orte("s2").map((m) => [m.ev, m.data.x]), [["pk:ort", 2]]);
  assert.equal(orte("s1").length, 0);
});
