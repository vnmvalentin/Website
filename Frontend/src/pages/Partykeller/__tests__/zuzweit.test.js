// npm test -- Partykeller — Runde 22 (zuzweit.js): wer frei ist für eine Geste, und die vertauschten Namen der Kater-Brille.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARM, GELD, KUSS_MAX, ZWEI, stehtFrei, vertauscht } from "../zuzweit.js";

test("Frei für eine Geste ist, wer steht: nicht auf dem Sofa, an der Stange, am Airhockey oder beim Armdrücken", () => {
  assert.equal(stehtFrei({ sitz: null, stange: false, hockey: null, arm: null }), true);
  assert.equal(stehtFrei({ sitz: 0, stange: false, hockey: null, arm: null }), false);
  assert.equal(stehtFrei({ sitz: null, stange: 2, hockey: null, arm: null }), false);
  assert.equal(stehtFrei({ sitz: null, stange: false, hockey: 0, arm: null }), false);
  assert.equal(stehtFrei({ sitz: null, stange: false, hockey: null, arm: 1 }), false);
  assert.equal(stehtFrei(null), false);
});

test("Kater-Brille: jeder trägt den Namen des Nächsten; allein bleibt der eigene", () => {
  const leute = [{ id: 4, name: "Anna" }, { id: 7, name: "Ben" }, { id: 9, name: "Cy" }];
  const n = vertauscht(leute);
  assert.deepEqual([n.get(4), n.get(7), n.get(9)], ["Ben", "Cy", "Anna"]);
  assert.equal(vertauscht([leute[0]]).get(4), "Anna");
});

test("Die Zahlen passen zum Server (keller.js): vier Gesten mit Tasten 1 bis 4, Flecken, Scheine, Stehtisch", () => {
  assert.deepEqual(ZWEI.map((z) => [z.id, z.taste]), [["umarmen", "1"], ["five", "2"], ["kuss", "3"], ["klaps", "4"]]);
  assert.deepEqual([KUSS_MAX, GELD.nah, GELD.max, ARM.x, ARM.z, ARM.ab, ARM.nah], [5, 6.5, 40, 15.3, 5.0, 0.9, 4.5]);
});
