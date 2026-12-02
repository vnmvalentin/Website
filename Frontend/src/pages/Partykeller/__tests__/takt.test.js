// npm test -- Partykeller — Takt mittippen (takt.js) und Lautstärken im Übergang zweier Lieder (musik.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createTipper, taktBei } from "../takt.js";
import { anteil, sollVon } from "../musik.js";

test("Takt tippen: ein Tipp setzt nur den Schlag, ab vier Tipps kommt das Tempo dazu", () => {
  const t = createTipper();
  const schlag = 60000 / 150; // 400 ms
  let r = t.tipp(10_000);
  assert.deepEqual(r, { tempo: null, ab: 10_000, anzahl: 1 });
  r = t.tipp(10_000 + schlag);
  r = t.tipp(10_000 + 2 * schlag);
  assert.equal(r.tempo, null, "drei Tipps reichen noch nicht");
  r = t.tipp(10_000 + 3 * schlag);
  assert.deepEqual(r, { tempo: 150, ab: 10_000 + 3 * schlag, anzahl: 4 });
});

test("Takt tippen: verwackelte Tipper ergeben trotzdem das glatte Tempo, der Schlag liegt auf der Ausgleichsgeraden", () => {
  const t = createTipper();
  const schlag = 60000 / 160; // 375 ms
  const wackel = [12, -18, 9, -6, 15, -11, 4, -9];
  let r = null;
  wackel.forEach((w, i) => {
    r = t.tipp(50_000 + i * schlag + w);
  });
  assert.equal(r.tempo, 160);
  assert.ok(Math.abs(r.ab - (50_000 + 7 * schlag)) < 15, `Schlag ${r.ab} liegt nah am wahren letzten Schlag`);
});

test("Takt tippen: nach einer langen Pause beginnt die Reihe neu; das Tempo bleibt in den Grenzen", () => {
  const t = createTipper();
  for (let i = 0; i < 5; i += 1) t.tipp(1000 + i * 500);
  assert.equal(t.tipp(1000 + 4 * 500 + 5000).anzahl, 1, "Pause über zwei Sekunden: neue Reihe");
  const schnell = createTipper();
  let r = null;
  for (let i = 0; i < 6; i += 1) r = schnell.tipp(i * 100); // 600 Schläge/min getippt
  assert.equal(r.tempo, 220);
});

test("Laufender Schlag: ab dem Takt-Anker, ohne Anker ab Liedanfang; bei Pause keiner", () => {
  const party = { tempo: 120, taktAb: null, video: { startAt: 1000, pauseBei: null } };
  assert.equal(taktBei(party, 3000), 4, "zwei Sekunden bei 120 = vier Schläge");
  assert.equal(taktBei({ ...party, taktAb: 2000 }, 3000), 2);
  assert.equal(taktBei({ ...party, video: { startAt: 1000, pauseBei: 3 } }, 3000), null);
  assert.equal(taktBei({ tempo: 120, video: null }, 3000), null);
});

test("Übergang: das alte Lied wird leiser, das neue lauter — in der Mitte zusammen so laut wie eines allein", () => {
  const video = { nr: 1, startAt: 0, pauseBei: null };
  const wechsel = { ab: 10_000, um: 19_500, video: { nr: 2, startAt: 11_500, pauseBei: null } };
  assert.equal(anteil(1, video, null, 5000), 1);
  assert.equal(anteil(2, video, null, 5000), 0);
  // vor dem ersten Ton des neuen Lieds (Vorlauf) ändert sich noch nichts
  assert.equal(anteil(1, video, wechsel, 11_000), 1);
  assert.equal(anteil(2, video, wechsel, 11_000), 0);
  const mitte = 15_500;
  const a = anteil(1, video, wechsel, mitte);
  const b = anteil(2, video, wechsel, mitte);
  assert.ok(Math.abs(a - b) < 1e-9 && Math.abs(a * a + b * b - 1) < 1e-9, "gleiche Leistung");
  assert.ok(anteil(1, video, wechsel, 19_500) < 1e-9);
  assert.equal(anteil(2, video, wechsel, 19_500), 1);
  assert.equal(anteil(3, video, wechsel, mitte), 0, "ein fremdes Lied spielt nicht");
  // in die Stille: nur das alte Lied blendet aus, über die ganze Dauer
  const stille = { ab: 10_000, um: 14_000, video: null };
  assert.ok(Math.abs(anteil(1, video, stille, 12_000) - Math.cos(Math.PI / 4)) < 1e-9);
});

test("Sollstelle: läuft mit der Zeit, steht bei Pause, ist vor dem Anfang negativ", () => {
  assert.equal(sollVon({ startAt: 1000, pauseBei: null }, 4000), 3);
  assert.equal(sollVon({ startAt: 1000, pauseBei: 42 }, 4000), 42);
  assert.equal(sollVon({ startAt: 5000, pauseBei: null }, 4000), -1);
});
