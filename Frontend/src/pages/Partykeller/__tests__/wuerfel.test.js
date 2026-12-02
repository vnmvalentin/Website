// Illusionswürfel (Runde 61, 2.12.2026): Zeitleiste, Welten, Grenze — und dieselben Zahlen wie im Server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { WELTEN, WUERFEL, WUERFEL_ZEIT, autoWelt, imWuerfel, wuerfelGrenze, wuerfelJetzt } from "../wuerfel.js";

// Maße aus scene/technik.js (lässt sich in Node nicht laden): Tanzfläche 10 × 8 Kacheln zu 1,3 m um (0, −2,4); Bühne
const TANZFLAECHE = { x0: -6.5, x1: 6.5, z0: -7.6, z1: 2.8 };
const BUEHNE = { x: 4.4, z0: -13.0, z1: -9.5 };
import { VIP_TANZ } from "../ebenen.js";

const K = createRequire(import.meta.url)("../../../../../Backend/partykeller/keller.js");
const Z = WUERFEL_ZEIT;
const AB = 1_000_000;
const bei = (sek, w = {}) => wuerfelJetzt({ ab: AB, bis: null, welt: -1, weltAb: null, vor: null, start: 0, ...w }, AB + sek * 1000);

test("Zahlen wie im Server (Backend keller.js WUERFEL_*)", () => {
  assert.equal(Z.zu * 1000, K.WUERFEL_ZU_MS);
  assert.equal(Z.auf * 1000, K.WUERFEL_AUF_MS);
  assert.equal(Z.frueh * 1000, K.WUERFEL_FRUEH_MS);
  assert.equal(Z.max * 1000, K.WUERFEL_MAX_MS);
  assert.equal(Z.wechsel * 1000, K.WUERFEL_WECHSEL_MS);
  assert.equal(WELTEN.length, K.WUERFEL_WELTEN);
  for (const k of ["x0", "x1", "z0", "z1"]) assert.equal(WUERFEL[k], K.WUERFEL[k], k);
});

test("Der Kasten umschließt Tanzfläche und DJ-Bühne, die gläserne VIP-Fläche bleibt draußen", () => {
  assert.ok(WUERFEL.x0 < TANZFLAECHE.x0 - 0.5 && WUERFEL.x1 > TANZFLAECHE.x1 + 0.5);
  assert.ok(WUERFEL.z1 > TANZFLAECHE.z1 + 0.5 && WUERFEL.z0 < BUEHNE.z0);
  assert.ok(WUERFEL.x0 < -BUEHNE.x && WUERFEL.x1 > BUEHNE.x);
  assert.ok(WUERFEL.z1 + WUERFEL.dick < VIP_TANZ.z0 - 0.3);
});

test("Zeitleiste: Wände, dann Decke, dicht ab `zu`; von selbst wieder auf nach `max`; vorher und nachher nichts", () => {
  assert.equal(bei(-0.1), null);
  assert.equal(wuerfelJetzt(null, AB), null);
  const a = bei(0.5);
  assert.ok(a.wand > 0 && a.wand < 0.1 && a.decke === 0 && !a.dicht && a.hell === 0);
  assert.equal(Math.round(a.zaehler * 10) / 10, Z.zu - 0.5);
  const b = bei(5.2);
  assert.ok(b.wand === 1 && b.decke > 0 && b.decke < 1 && !b.dicht);
  const c = bei(Z.zu + 2);
  assert.deepEqual([c.wand, c.decke, c.dicht, c.hell, c.zaehler], [1, 1, true, 1, null]);
  // kurz vor dem Ende blendet die Welt aus, dann erst die Decke, dann die Wände
  assert.ok(bei(Z.max - 0.3).hell < 0.3 && bei(Z.max - 0.3).dicht);
  const d = bei(Z.max + 1);
  assert.ok(!d.dicht && d.oeffnet && d.hell === 0 && d.decke < 1 && d.wand === 1);
  assert.ok(bei(Z.max + 4).wand < 0.5 && bei(Z.max + 4).decke === 0);
  assert.equal(bei(Z.max + Z.auf), null);
  // der DJ öffnet früher
  const e = wuerfelJetzt({ ab: AB, bis: AB + 20000, welt: 0, start: 0 }, AB + 21000);
  assert.ok(e.oeffnet && !e.dicht);
  assert.equal(wuerfelJetzt({ ab: AB, bis: AB + 20000, welt: 0, start: 0 }, AB + 20000 + Z.auf * 1000), null);
});

test("Ohne Sprünge: Wand, Decke und Helligkeit ändern sich von Bild zu Bild nur wenig", () => {
  let vor = bei(0);
  for (let s = 1 / 60; s < Z.max + Z.auf; s += 1 / 60) {
    const k = bei(s);
    if (!k) break;
    for (const f of ["wand", "decke", "hell"]) assert.ok(Math.abs(k[f] - vor[f]) < 0.03, `${f} springt bei ${s.toFixed(2)} s`);
    vor = k;
  }
});

test("Automatik: alle `wechsel` Sekunden die nächste Welt, mit Überblenden; jede kommt dran", () => {
  assert.equal(bei(Z.zu + 1, { start: 3 }).welt, 3);
  assert.equal(bei(Z.zu + 1, { start: 3 }).mix, 1, "die erste Welt blendet nicht aus einer anderen über");
  const k = bei(Z.zu + Z.wechsel + 0.6, { start: 3 });
  assert.deepEqual([k.welt, k.weltVor], [4, 3]);
  assert.ok(k.mix > 0.1 && k.mix < 0.5);
  assert.equal(bei(Z.zu + Z.wechsel + Z.blende + 0.1, { start: 3 }).mix, 1);
  assert.equal(bei(Z.zu + 2 * Z.wechsel + 5, { start: 3 }).welt, 0);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => autoWelt(i * Z.wechsel, 0)), [0, 1, 2, 3, 4]);
});

test("Gewählte Welt: bleibt, blendet von der vorigen über", () => {
  const w = { welt: 1, weltAb: AB + 30000, vor: 4 };
  const k = wuerfelJetzt({ ab: AB, bis: null, start: 0, ...w }, AB + 31000);
  assert.deepEqual([k.welt, k.weltVor], [1, 4]);
  assert.ok(k.mix > 0.3 && k.mix < 0.6);
  const spaeter = wuerfelJetzt({ ab: AB, bis: null, start: 0, ...w }, AB + 150000);
  assert.deepEqual([spaeter.welt, spaeter.mix], [1, 1]);
});

test("Grenze: drinnen bleibt drin, draußen bleibt draußen — hinten geht es nicht hinaus", () => {
  assert.equal(imWuerfel(0, -2), true);
  assert.equal(imWuerfel(0, 6), false);
  assert.deepEqual(wuerfelGrenze(0, -2, true), [0, -2]);
  assert.deepEqual(wuerfelGrenze(9, 5, true), [WUERFEL.x1 - 0.5, WUERFEL.z1 - 0.5]);
  assert.deepEqual(wuerfelGrenze(12, 6, false), [12, 6]);
  assert.deepEqual(wuerfelGrenze(7.3, 0, false), [WUERFEL.x1 + 0.5, 0]);
  assert.deepEqual(wuerfelGrenze(0, 3.2, false), [0, WUERFEL.z1 + 0.5]);
  // direkt an der Rückwand: zur Seite hinaus, nie hinter die LED-Wand
  const [x, z] = wuerfelGrenze(0.2, WUERFEL.z0 + 0.1, false);
  assert.ok(z > WUERFEL.z0 && (Math.abs(x) >= WUERFEL.x1 + 0.5 || z >= WUERFEL.z1 + 0.5));
});

test("Kamera von draußen: der Weg zur Kamera endet vor der Wand; an der Wand entlang bleibt er frei", async () => {
  const { wuerfelSchnitt } = await import("../wuerfel.js");
  // Figur vorn vor dem Würfel, Kamera 7 m dahinter Richtung Bühne: schon nach einem Bruchteil wäre sie im Kasten
  const k = wuerfelSchnitt(0, 5, 0, -2);
  assert.ok(k > 0 && k < 0.2);
  const z = 5 + (-2 - 5) * k;
  assert.ok(Math.abs(z - (WUERFEL.z1 + WUERFEL.dick + 0.35)) < 1e-9);
  // Kamera vom Würfel weg oder seitlich an ihm vorbei: frei
  assert.equal(wuerfelSchnitt(0, 5, 0, 12), 1);
  assert.equal(wuerfelSchnitt(9, -2, 9, -9), 1);
  assert.equal(wuerfelSchnitt(9, -2, 14, -2), 1);
  // von der Seite hinein
  assert.ok(wuerfelSchnitt(10, -2, 3, -2) < 0.35);
});
