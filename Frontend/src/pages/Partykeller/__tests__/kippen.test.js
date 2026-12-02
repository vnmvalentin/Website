// Kippboden (26.11.2026): Zeitleiste, Grenzen und Rutschen der kippenden Tanzfläche.
import { test } from "node:test";
import assert from "node:assert/strict";
import { KIPP, RUTSCH, kippStand, rutschen } from "../kippen.js";
import { flugJetzt } from "../flug.js";

// Tanzfläche: 10 × 8 Kacheln zu 1,3 m um (0, −2,4) — scene/technik.js TANZFLAECHE; Rand 0,4 m (saalSzene FLUG_RAND)
const HALB = { x: 6.5 - 0.4, z: 5.2 - 0.4 };

test("Dauer wie im Server (Backend keller.js KIPP_MS)", () => {
  assert.equal(KIPP.sek * 1000, 41000, "Backend keller.js KIPP_MS gleich halten");
});

test("Zeitleiste: Zähler, Rand zu, hoch und wieder unten; vorher und nachher nichts", () => {
  assert.equal(kippStand(-0.1, 5), null);
  assert.equal(kippStand(KIPP.sek, 5), null);
  const a = kippStand(0, 5);
  assert.deepEqual([a.zaehler, a.gesperrt, a.hub], [KIPP.zaehler, false, 0]);
  const b = kippStand(KIPP.zaehler + 0.01, 5);
  assert.deepEqual([b.zaehler, b.gesperrt], [null, true]);
  assert.equal(kippStand(20, 5).hub, KIPP.hub);
  assert.equal(kippStand(KIPP.senken[1] + 0.1, 5).hub, 0);
  assert.equal(kippStand(KIPP.senken[1] + 0.1, 5).gesperrt, false);
  // bis die Fläche oben ist und wenn sie sich wieder aufgerichtet hat, liegt sie flach
  for (const s of [3, 6.5, 7.4, 36.6, 38]) {
    const k = kippStand(s, 5);
    assert.ok(Math.hypot(k.kx, k.kz) < 1e-9, `flach bei ${s} s`);
  }
});

test("Kippen: nie steiler als erlaubt, ohne Sprünge, wird wild genug; gleicher Zufall = gleiches Muster", () => {
  for (const seed of [1, 77, 512, 999]) {
    let max = 0;
    let vor = kippStand(0, seed);
    for (let s = 1 / 60; s < KIPP.sek; s += 1 / 60) {
      const k = kippStand(s, seed);
      const b = Math.hypot(k.kx, k.kz);
      assert.ok(b <= KIPP.max + 1e-9, `zu steil bei ${s.toFixed(2)} s (Zufall ${seed})`);
      assert.ok(Math.hypot(k.kx - vor.kx, k.kz - vor.kz) < 0.03, `Sprung bei ${s.toFixed(2)} s (Zufall ${seed})`);
      assert.ok(Math.abs(k.hub - vor.hub) < 0.03);
      if (s > 14 && s < 34) max = Math.max(max, b);
      vor = k;
    }
    assert.ok(max > 0.2, `zu zahm: ${max.toFixed(3)} rad (Zufall ${seed})`);
  }
  assert.deepEqual(kippStand(20, 42), kippStand(20, 42));
  assert.notDeepEqual(kippStand(20, 42), kippStand(20, 43));
});

test("Rutschen: bergab je nach Neigung, mit Höchsttempo; flach klingt es ab", () => {
  const r1 = rutschen({ x: 0, z: 0 }, 0, 0.2, 0.1);
  assert.ok(r1.x < 0 && r1.z === 0, "kz > 0: +x liegt höher — es geht nach −x");
  const r2 = rutschen({ x: 0, z: 0 }, 0.2, 0, 0.1);
  assert.ok(r2.z > 0 && r2.x === 0, "kx > 0: +z liegt tiefer — es geht nach +z");
  let v = { x: 0, z: 0 };
  for (let i = 0; i < 600; i += 1) v = rutschen(v, KIPP.max, 0, 1 / 60);
  assert.ok(Math.hypot(v.x, v.z) <= RUTSCH.max + 1e-9);
  for (let i = 0; i < 600; i += 1) v = rutschen(v, 0, 0, 1 / 60);
  assert.ok(Math.hypot(v.x, v.z) < 0.01);
});

test("Wer nichts tut, rutscht irgendwann über den Rand (bei jedem Muster) — wer gegenhält, nicht so schnell", () => {
  for (const seed of [3, 150, 640, 901]) {
    const fall = (gegen) => {
      let x = 0;
      let z = 0;
      let v = { x: 0, z: 0 };
      for (let s = KIPP.hoch[1]; s < KIPP.ruhig[1]; s += 1 / 60) {
        const k = kippStand(s, seed);
        v = rutschen(v, k.kx, k.kz, 1 / 60);
        // gegenhalten: mit 2 m/s gegen die Rutschrichtung laufen (so schnell geht man im Saal etwa)
        const b = Math.hypot(v.x, v.z);
        const lx = gegen && b > 0.05 ? (-v.x / b) * Math.min(2, b + 0.5) : 0;
        const lz = gegen && b > 0.05 ? (-v.z / b) * Math.min(2, b + 0.5) : 0;
        x = Math.max(-HALB.x - 1, Math.min(HALB.x + 1, x + (v.x + lx) / 60));
        z = Math.max(-HALB.z - 1, Math.min(HALB.z + 1, z + (v.z + lz) / 60));
        if ((Math.abs(x) > HALB.x || Math.abs(z) > HALB.z) && b > RUTSCH.abAb) return s;
      }
      return null;
    };
    const ohne = fall(false);
    assert.ok(ohne !== null, `Zufall ${seed}: ohne Gegenhalten bleibt man oben`);
    const mit = fall(true);
    assert.ok(mit === null || mit > ohne + 3, `Zufall ${seed}: Gegenhalten hilft nicht (${ohne?.toFixed(1)} → ${mit?.toFixed(1)})`);
  }
});

test("flugJetzt: Kippboden aus party.flug — Hubhöhe, kein Geländer, Dach zu", () => {
  const fl = flugJetzt({ ab: 1_000_000, runter: 1_000_000 + 26500, unten: false, kipp: 17 }, 1_000_000 + 20_000);
  assert.ok(fl.kipp);
  assert.deepEqual([fl.hoehe, fl.gelaender, fl.offen, fl.oben, fl.gesperrt], [KIPP.hub, 0, 0, false, true]);
  assert.equal(fl.kipp.kx, kippStand(20, 17).kx);
  assert.equal(flugJetzt({ ab: 1_000_000, runter: 0, kipp: 17 }, 1_000_000 + KIPP.sek * 1000), null);
});
