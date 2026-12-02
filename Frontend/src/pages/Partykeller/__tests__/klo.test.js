// npm test -- Partykeller — Klo (klo.js): Lage und das Kürzen der Striche für die Kritzelwand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BECKEN, KLO, KRITZEL_PUNKTE, PISSOIRS, SCHUESSELN, STIFTE, WAND, imKlo, kuerze } from "../klo.js";

test("Schüsseln und Waschbecken stehen im Klo, der Saal davor nicht", () => {
  assert.equal(SCHUESSELN.length, 3);
  for (const s of [...SCHUESSELN, ...BECKEN, ...PISSOIRS]) assert.equal(imKlo(s.x, s.z - 0.5), true);
  assert.ok(Math.abs(WAND.b / WAND.h - WAND.pxB / WAND.pxH) < 0.01, "die Kritzelwand hat das Seitenverhältnis ihres Bilds");
  assert.ok(WAND.b < KLO.x1 - KLO.x0 && WAND.y + WAND.h / 2 < KLO.hoch);
  assert.equal(imKlo(KLO.x0 - 1, (KLO.tuer.z0 + KLO.tuer.z1) / 2), false);
  assert.ok(KLO.tuer.z0 >= KLO.z0 && KLO.tuer.z1 < KLO.z1);
});

test("Kürzen: kurze Striche bleiben, lange werden gleichmäßig ausgedünnt, Anfang und Ende bleiben", () => {
  assert.deepEqual(kuerze([[0.12345, 0.5]]), [[0.123, 0.5]]);
  assert.deepEqual(kuerze([[0, 0], [1, 1]]), [[0, 0], [1, 1]]);
  const lang = Array.from({ length: 500 }, (_, i) => [i / 499, 0.25]);
  const k = kuerze(lang);
  assert.equal(k.length, KRITZEL_PUNKTE);
  assert.deepEqual([k[0], k[k.length - 1]], [[0, 0.25], [1, 0.25]]);
  for (let i = 1; i < k.length; i += 1) assert.ok(k[i][0] > k[i - 1][0], "in der Reihenfolge des Zeichnens");
});

test("Kürzen: Punkte außerhalb der Wand werden an den Rand gelegt", () => {
  assert.deepEqual(kuerze([[-0.5, 2]]), [[0, 1]]);
});

test("Zehn Stifte (wie im Backend)", () => {
  assert.equal(STIFTE.length, 10);
});
