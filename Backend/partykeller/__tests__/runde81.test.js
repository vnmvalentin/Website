// node --test partykeller/__tests__/runde81.test.js — Runde 81 (4.12.2026): Notausgang hinten rechts in der Rückwand
// (Nutzer: „eine kleine Hintertür links von der Billard Eisbar Tür … wie eine art notausgang … zum festival platz“).
// Seite und Server haben denselben Durchgang; man kommt vom Saal durch die Tür auf die Festwiese und zurück, aber nicht
// neben der Tür durch die Wand; in der Tür gehört man zu Saal und Wiese.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const aussen = require("../aussen");

const SEITE = path.join(__dirname, "../../../Frontend/src/pages/Partykeller");
const laden = (datei) => import(pathToFileURL(path.join(SEITE, datei)).href);

const notFlaeche = (liste) => liste.find((f) => f.name === "notausgang");

test("Seite und Server: dieselbe Fläche „notausgang“, gleich viele Flächen", async () => {
  const A = await laden("aussen.js");
  assert.ok(notFlaeche(aussen.FLAECHEN), "Server hat die Fläche");
  assert.deepEqual(notFlaeche(A.FLAECHEN), notFlaeche(aussen.FLAECHEN));
  assert.equal(A.FLAECHEN.length, aussen.FLAECHEN.length);
});

test("Die Fläche liegt in der Tür und reicht in Saal und Festwiese hinein", async () => {
  const A = await laden("aussen.js");
  const N = A.NOTAUSGANG;
  const f = notFlaeche(A.FLAECHEN);
  // mittig in der Tür, mit Platz für den Blob (Radius 0,45) zu beiden Seiten der Öffnung
  assert.ok(f.x0 - 0.45 >= N.x0 - 1e-9 && f.x1 + 0.45 <= N.x1 + 1e-9, "Blob passt durch die Öffnung");
  const saal = A.FLAECHEN.find((g) => g.name !== "notausgang" && g.z0 <= -13.3 && g.x0 <= 16 && g.x1 >= 16 && g.z1 > -10);
  assert.ok(saal, "eine Saal-Fläche reicht bis an die Rückwand");
  assert.ok(f.z1 > saal.z0, "überlappt den Saal");
  const wiese = A.FLAECHEN.find((g) => g.name === "festwiese");
  assert.ok(f.z0 < wiese.z1 && f.x0 >= wiese.x0 && f.x1 <= wiese.x1, "überlappt die Festwiese");
});

test("Gehen: vom Saal durch die Tür auf die Wiese bleibt jeder Schritt, wie er ist — Seite und Server", async () => {
  const A = await laden("aussen.js");
  for (let z = -12; z >= -17.5; z -= 0.1) {
    for (const x of [15.8, 16, 16.2]) {
      const s = A.begehbar(x, z);
      assert.ok(Math.abs(s.x - x) < 1e-9 && Math.abs(s.z - z) < 1e-9, `Seite ${x}/${z.toFixed(1)} → ${s.x}/${s.z}`);
      const b = aussen.begehbar(x, z, false);
      assert.ok(Math.abs(b.x - x) < 1e-9 && Math.abs(b.z - z) < 1e-9, `Server ${x}/${z.toFixed(1)} → ${b.x}/${b.z}`);
    }
  }
});

test("Neben der Tür bleibt die Wand zu: dort wird man zurückgeschoben", async () => {
  const A = await laden("aussen.js");
  for (const x of [10, 13, 14.8, 17.2, 19]) {
    const p = A.begehbar(x, -14.8);
    // entweder zurück in den Saal oder in die Tür, aber nicht im Streifen hinter dem Haus neben der Tür
    const inTuer = p.x >= 15.75 - 1e-9 && p.x <= 16.25 + 1e-9;
    assert.ok(p.z > -13.6 || inTuer, `x ${x}: ${p.x}/${p.z}`);
    const b = aussen.begehbar(x, -14.8, false);
    assert.deepEqual(b, p, `Server gleich bei x ${x}`);
  }
});

test("Zonen und Räume: drinnen Saal, hinter dem Zaun Festwiese, in der Tür beides", async () => {
  const A = await laden("aussen.js");
  const R = await laden("raeume.js");
  assert.equal(A.zoneBei(16, -13), "saal");
  assert.equal(A.zoneBei(16, -16.4), "festwiese");
  assert.equal(aussen.zoneBei(16, -16.4), "festwiese");
  for (const z of [-13.2, -14, -14.6, -15.4, -16]) {
    const r = R.raeumeBei(16, z);
    assert.ok(r.has("saal") && r.has("festwiese"), `z ${z}: ${[...r]}`);
  }
  // weit drinnen und weit draußen nur einer
  assert.ok(!R.raeumeBei(16, -10).has("festwiese"));
  assert.ok(!R.raeumeBei(16, -20).has("saal"));
});

test("Tür geht auf, wer davor steht; der Blick bleibt im Durchgang", async () => {
  const A = await laden("aussen.js");
  assert.ok(A.amNotausgang(16, -13));
  assert.ok(A.amNotausgang(16, -15.5));
  assert.ok(!A.amNotausgang(16, -11));
  assert.ok(!A.amNotausgang(12, -13.5));
  const k = A.notausgangKamera(16, -14);
  assert.ok(k && k.eng && k.x0 < 16 && k.x1 > 16 && k.z0 < -14 && k.z1 > -14);
  assert.equal(A.notausgangKamera(13, -13.5), null);
  assert.equal(A.notausgangKamera(16, -11), null);
});
