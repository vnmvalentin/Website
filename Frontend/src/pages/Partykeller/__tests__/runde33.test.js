// Runde 33 (27.11.2026): Kippe, Peitsche und Handschellen gibt es nur an ihrem Ort — gemerkt werden sie nie; das Bett
// im roten Zimmer liegt auf der Liegefläche; der Airhockey-Tisch steht wie der Bierpong-Tisch beim Eingang.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DING, DING_ORT, ohneOrtsDing, sauberTeile } from "../teile.js";
import { BETT, VIP_RAEUME } from "../ebenen.js";
import { HOCKEY } from "../hockey.js";
import { PONG } from "../bierpong.js";
import { RAZZIA, RAZZIA_MS, RAZZIA_POLIZEI, RAZZIA_T, razziaPhase, razziaPlatz } from "../einsatz.js";

test("Sachen vom Ort: genau Kippe, Peitsche, Handschellen — und sie fallen beim Merken heraus", () => {
  assert.deepEqual([...DING_ORT].sort((a, b) => a - b), [DING.kippe, DING.peitsche, DING.handschellen]);
  for (const nr of DING_ORT) assert.equal(ohneOrtsDing(sauberTeile({ ding: nr, brille: 1 })).ding, 0);
  const satz = sauberTeile({ ding: DING.troete, brille: 1 });
  assert.equal(ohneOrtsDing(satz), satz, "alles andere bleibt, wie es ist");
});

test("Bett: Mitte auf der Liegefläche, Aufstehen davor im roten Zimmer, liegend mit dem Kopf am Kopfteil", () => {
  const b = VIP_RAEUME.bett;
  assert.ok(BETT.x > b.x0 && BETT.x < b.x1 && BETT.z > b.z0 && BETT.z < b.z1);
  const rot = VIP_RAEUME.raeume[0];
  assert.ok(BETT.ab.x > b.x1 && BETT.ab.x < VIP_RAEUME.x1 && BETT.ab.z > rot.z0 && BETT.ab.z < rot.z1);
  // Kopf liegt etwa einen Meter vor dem Halter (Richtung Kopfteil, −x): er bleibt auf dem Bett
  assert.ok(BETT.lage.x - 1.0 > b.x0 && BETT.lage.x < b.x1 + 0.5);
});

test("Razzia: Abschnitte in der richtigen Folge, Dauer wie im Server, Plätze vor der Tanzfläche frei von Tischen", () => {
  assert.deepEqual(Object.keys(RAZZIA), ["anfahrt", "sammeln", "sturm", "haende", "enthuellen", "tanzen", "abgang"]);
  assert.equal(RAZZIA_MS, 147600, "Backend keller.js RAZZIA_MS gleich halten");
  assert.equal(RAZZIA_T.enthuellen[0] * 1000, 18000, "Backend keller.js RAZZIA_MUSIK_MS gleich halten");
  assert.ok(RAZZIA.tanzen >= 120, "gut 2 Minuten an Stange und Käfig (Nutzer)");
  assert.equal(razziaPhase(0.1), "anfahrt");
  assert.equal(razziaPhase(RAZZIA_T.sturm[0] + 0.1), "sturm");
  assert.equal(razziaPhase(RAZZIA_T.ende + 0.1), null);
  for (let i = 0; i < 16; i += 1) {
    const p = razziaPlatz(i);
    assert.ok(p.z > 2.8 && p.z < 8.7 && Math.abs(p.x) < 3.75, `Platz ${i}: ${JSON.stringify(p)}`); // vor der Tanzfläche, nicht in Bierpong/Airhockey
  }
  for (const pz of RAZZIA_POLIZEI) assert.ok(Math.abs(pz.stand.x) < 3.75 && pz.stand.z > razziaPlatz(0).z, "Polizei zwischen Gästen und Tür");
});

test("Airhockey steht nahe beim Eingang, gespiegelt zum Bierpong-Tisch", () => {
  assert.ok(Math.abs(Math.abs(HOCKEY.x) - Math.abs(PONG.x)) < 1 && Math.sign(HOCKEY.x) !== Math.sign(PONG.x));
  assert.ok(HOCKEY.z > 8 && HOCKEY.z < 12);
});
