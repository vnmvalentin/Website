// npm test -- Partykeller — Bierpong (bierpong.js): Becher, wer an einem Ende steht, Bogen des Balls; dazu der
// Radierer der Kritzelwand (klo.js) und das großzügige Mitfliegen (scene/technik.js plattformNah).
import { test } from "node:test";
import assert from "node:assert/strict";
import { BECHER, PONG, TISCH, ballHoch, becherOrte, endeBei } from "../bierpong.js";
import { RADIERER, STIFTE } from "../klo.js";

test("Becher: sechs je Ende, spiegelbildlich, alle auf dem Tisch und ohne sich zu berühren", () => {
  const a = becherOrte(0);
  const b = becherOrte(1);
  assert.equal(a.length, BECHER);
  a.forEach(([x, y], i) => {
    assert.equal(b[i][0], -x);
    assert.equal(b[i][1], y);
    assert.ok(x < 0 && Math.abs(x) + TISCH.becher <= TISCH.l && Math.abs(y) + TISCH.becher <= TISCH.b);
    for (let j = i + 1; j < a.length; j += 1) assert.ok(Math.hypot(a[j][0] - x, a[j][1] - y) >= TISCH.becher * 1.9, `Becher ${i} und ${j}`);
  });
});

test("Ende: nur hinter einem Ende und nah genug; die Seite folgt aus der Stelle", () => {
  assert.equal(endeBei(PONG.x - TISCH.l - 0.7, PONG.z), 0);
  assert.equal(endeBei(PONG.x + TISCH.l + 0.7, PONG.z + 0.3), 1);
  assert.equal(endeBei(PONG.x, PONG.z + 1), null, "an der Längsseite");
  assert.equal(endeBei(PONG.x + 6, PONG.z), null, "zu weit weg");
});

test("Ball: startet in der Hand, landet auf dem Ziel und fliegt dazwischen im Bogen darüber", () => {
  assert.equal(ballHoch(0, 0.5), 0.5);
  assert.equal(ballHoch(1, 0.5), 0);
  assert.ok(ballHoch(0.5, 0.5) > 0.5);
  assert.equal(ballHoch(2, 0.5), 0, "über das Ende hinaus bleibt er liegen");
});

test("Radierer: eine eigene Nummer hinter den Stiften", () => {
  assert.equal(RADIERER, STIFTE.length);
});
