// node --test partykeller/__tests__/*.test.js — Hüpfburg (Runde 71, 3.12.2026, Nutzer: „wirklich bouncy“): Wer mit
// Schwung hüpft, meldet die Höhe (pk:huepf); der Server reicht sie an die anderen weiter — nur vom Polster, nicht zu oft,
// nie höher als im Browser möglich. Polster und Obergrenze gleich mit Frontend/src/pages/Partykeller/huepfburg.js.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller, HUEPFBURG } = require("../keller");

function aufbau(n = 2) {
  let t = 40_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "P0", token: "tok-huepf-0" }, {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `P${i}`, token: `tok-huepf-${i}` }, {});
  const room = [...k._rooms.values()][0];
  return { k, room, gesendet, weiter: (ms) => (t += ms), huepf: (an) => gesendet.filter((g) => g.id === an && g.ev === "pk:huepf") };
}

const MITTE = { x: (HUEPFBURG.x0 + HUEPFBURG.x1) / 2, z: (HUEPFBURG.z0 + HUEPFBURG.z1) / 2, r: 0 };

test("Werte gleich mit dem Browser (Polster, Obergrenze)", async () => {
  const datei = path.resolve(__dirname, "../../../Frontend/src/pages/Partykeller/huepfburg.js");
  const F = await import(pathToFileURL(datei).href);
  for (const s of ["x0", "x1", "z0", "z1"]) assert.equal(HUEPFBURG[s], F.HUEPFBURG[s], s);
  assert.equal(HUEPFBURG.max, F.HUEPFEN.max);
  // ein Hüpfer dauert länger als die Sperre (sonst gingen Meldungen verloren)
  assert.ok(F.huepfFlug(F.HUEPFEN.basis) * 1000 > HUEPFBURG.ms);
});

test("Hüpfer mit Schwung auf dem Polster: die anderen bekommen die Höhe, man selbst nicht", () => {
  const w = aufbau(3);
  w.k.ort("s0", MITTE);
  const p0 = w.room.leute[0];
  assert.ok(p0.ort && Math.abs(p0.ort.x - MITTE.x) < 1e-9, "der Hof ist begehbar, die Hüpfburg steht darin");
  assert.equal(w.k.huepf("s0", { h: 2.4 }).ok, true);
  assert.deepEqual(w.huepf("s1").map((g) => g.d), [{ id: p0.id, h: 2.4 }]);
  assert.equal(w.huepf("s2").length, 1);
  assert.equal(w.huepf("s0").length, 0);
});

test("Nicht zu oft, nie höher als möglich, nur auf dem Polster, nur gültige Höhen", () => {
  const w = aufbau(2);
  w.k.ort("s0", MITTE);
  w.k.huepf("s0", { h: 1.2 });
  assert.equal(w.k.huepf("s0", { h: 2 }).still, true, "gleich danach: still verworfen");
  assert.equal(w.huepf("s1").length, 1);
  w.weiter(HUEPFBURG.ms + 1);
  w.k.huepf("s0", { h: 99 });
  assert.equal(w.huepf("s1").at(-1).d.h, HUEPFBURG.max);
  w.weiter(HUEPFBURG.ms + 1);
  for (const h of [-1, "x", null, Infinity]) assert.equal(w.k.huepf("s0", { h }).ok, false);
  // vom Hof neben der Hüpfburg aus: nichts
  w.k.ort("s0", { x: HUEPFBURG.x1 + 3, z: MITTE.z, r: 0 });
  assert.equal(w.k.huepf("s0", { h: 2 }).ok, false);
  assert.equal(w.huepf("s1").length, 2);
});
