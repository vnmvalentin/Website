// npm test -- Spieleabend — Grundriss des Hauses (scene/gebaeude.js): jeder Raum hängt mit genau einer Öffnung am
// Flur, die Öffnungen liegen auf beiden Seiten an derselben Stelle, und das Umrechnen von Ort zu Ort geht auf.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ORTE, umrechnen } from "../scene/gebaeude.js";
import { SPIELE } from "../spiele.js";

const RAUM = 8; // halbe Kantenlänge eines Orts (wie scene/raum.js)
/** Mitte einer Öffnung in den Koordinaten ihres Orts. */
const punkt = (o) => (o.wand % 2 === 0 ? { x: o.pos, z: o.wand === 0 ? -RAUM : RAUM } : { x: o.wand === 1 ? -RAUM : RAUM, z: o.pos });
const nah = (a, b, was) => assert.ok(Math.abs(a - b) < 1e-9, `${was}: ${a} ≠ ${b}`);

test("Haus: jedes Spiel hat einen Raum am Flur, der Flur zu jedem Raum eine Öffnung", () => {
  const spiele = Object.keys(SPIELE).filter((id) => !SPIELE[id].flur);
  assert.deepEqual(Object.keys(ORTE).sort(), ["flur", ...spiele].sort());
  assert.deepEqual(ORTE.flur.oeffnungen.map((o) => o.ziel).sort(), [...spiele].sort());
  for (const id of spiele) {
    assert.equal(ORTE[id].oeffnungen.length, 1);
    assert.equal(ORTE[id].oeffnungen[0].ziel, "flur");
    assert.equal(ORTE[id].oeffnungen[0].wand, 2, "die Öffnung liegt in der Vorderwand, das Fenster hinten zeigt nach draußen");
  }
});

test("Haus: die Öffnung eines Raums und die des Flurs liegen an derselben Stelle", () => {
  for (const o of ORTE.flur.oeffnungen) {
    const raum = ORTE[o.ziel];
    const imFlur = umrechnen(raum, ORTE.flur, punkt(raum.oeffnungen[0]));
    const soll = punkt(o);
    nah(imFlur.x, soll.x, `${o.ziel} x`);
    nah(imFlur.z, soll.z, `${o.ziel} z`);
  }
});

test("Haus: Räume überlappen sich nicht und liegen direkt am Flur", () => {
  const ids = Object.keys(ORTE);
  for (const a of ids) {
    for (const b of ids) {
      if (a >= b) continue;
      const dx = Math.abs(ORTE[a].x - ORTE[b].x);
      const dz = Math.abs(ORTE[a].z - ORTE[b].z);
      assert.ok(dx >= 2 * RAUM - 1e-9 || dz >= 2 * RAUM - 1e-9, `${a} und ${b} überlappen sich`);
    }
  }
});

test("Haus: Umrechnen geht hin und zurück auf; wer durch die Öffnung tritt, steht im Raum und schaut hinein", () => {
  for (const o of ORTE.flur.oeffnungen) {
    const raum = ORTE[o.ziel];
    const p = { x: 1.25, z: -3.5, r: 0.7 };
    const zurueck = umrechnen(raum, ORTE.flur, umrechnen(ORTE.flur, raum, p));
    nah(zurueck.x, p.x, "x");
    nah(zurueck.z, p.z, "z");
    nah(Math.cos(zurueck.r), Math.cos(p.r), "Blick");
    // im Flur einen Schritt hinter der Schwelle, Blick hinaus: im Raum einen Schritt vor seiner Vorderwand, Blick hinein
    const s = punkt(o);
    const aussen = o.wand < 2 ? -1 : 1;
    const hinaus = o.wand % 2 === 0 ? { x: s.x, z: s.z + aussen * 0.5, r: aussen < 0 ? Math.PI : 0 } : { x: s.x + aussen * 0.5, z: s.z, r: (aussen * Math.PI) / 2 };
    const drin = umrechnen(ORTE.flur, raum, hinaus);
    nah(drin.x, raum.oeffnungen[0].pos, `${o.ziel}: mittig in der Öffnung`);
    nah(drin.z, RAUM - 0.5, `${o.ziel}: einen halben Schritt im Raum`);
    nah(Math.cos(drin.r), -1, `${o.ziel}: Blick in den Raum (−z)`);
  }
});
