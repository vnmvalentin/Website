// npm test -- Partykeller — Runde 23 (aussen.js): begehbare Flächen, Zonen und wie laut die Musik draußen ist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DOENER, FLAECHEN, HOF, POOL, SPRUECHE, STEHER, STRASSE, TIER_SITZE, TUER_EINGANG, TUER_HOF, begehbar, musikFaktor, zoneBei } from "../aussen.js";

test("Begehbar: Saal, Straße, Hof und die Türdurchgänge hängen zusammen; durch die Wand geht es nicht", () => {
  for (const [x, z] of [[0, 0], [0, 14], [0, 16.5], [-20, 9], [-23, 8]]) assert.deepEqual(begehbar(x, z), { x, z }, `${x} | ${z}`);
  assert.deepEqual(begehbar(6, 14.0), { x: 6, z: 13.4 }, "neben der Tür gegen die Vorderwand");
  assert.deepEqual(begehbar(6, 14.6), { x: 6, z: 14.9 }, "vom Gehweg zurück in die Wand");
  assert.deepEqual(begehbar(-19.8, 5), { x: -19.4, z: 5 }, "neben der Hoftür gegen die linke Wand");
  const ueberlappt = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  const f = Object.fromEntries(FLAECHEN.map((x) => [x.name, x]));
  assert.ok(ueberlappt(f.tuerEingang, f.saal) && ueberlappt(f.tuerEingang, f.strasse));
  assert.ok(ueberlappt(f.tuerHof, f.saal) && ueberlappt(f.tuerHof, f.hof));
  // die Durchgänge liegen in ihren Türöffnungen, die Flächen draußen in ihren Bereichen
  assert.ok(f.tuerEingang.x0 > TUER_EINGANG.x0 && f.tuerEingang.x1 < TUER_EINGANG.x1);
  assert.ok(f.tuerHof.z0 > TUER_HOF.z0 && f.tuerHof.z1 < TUER_HOF.z1);
  assert.ok(f.strasse.x0 > STRASSE.x0 && f.strasse.z1 < STRASSE.z1 && f.hof.x0 > HOF.x0 && f.hof.z1 < HOF.z1);
  // Dönerbude und Türsteher stehen auf dem Gehweg; vor der Theke kann man stehen
  assert.deepEqual(begehbar(DOENER.x, DOENER.z), { x: DOENER.x, z: DOENER.z });
  assert.equal(zoneBei(STEHER.x, STEHER.z), "strasse");
  assert.ok(SPRUECHE.length >= 4);
  // der Pool liegt ganz im Hof, rundum bleibt ein Weg; die Schwimmtiere liegen im Becken, abgestiegen wird am Rand
  const hof = f.hof;
  assert.ok(POOL.x0 > hof.x0 + 0.6 && POOL.x1 < hof.x1 - 2 && POOL.z0 > hof.z0 + 0.6 && POOL.z1 < hof.z1 - 0.6);
  for (const s of TIER_SITZE) {
    assert.ok(s.x > POOL.x0 && s.x < POOL.x1 && s.z > POOL.z0 && s.z < POOL.z1, "im Becken");
    assert.ok(!(s.ab.x > POOL.x0 && s.ab.x < POOL.x1 && s.ab.z > POOL.z0 && s.ab.z < POOL.z1), "absteigen am Rand");
    assert.deepEqual(begehbar(s.ab.x, s.ab.z), { x: s.ab.x, z: s.ab.z });
  }
});

test("Zonen: die Türdurchgänge zählen bis zur Wand zum Saal", () => {
  assert.deepEqual([zoneBei(0, 0), zoneBei(0, 13.9), zoneBei(0, 16), zoneBei(-19.9, 9), zoneBei(-22, 8)], ["saal", "saal", "strasse", "saal", "hof"]);
});

test("Musik: im Saal voll; draußen leise, an einer offenen Tür lauter, mit dem Abstand leiser", () => {
  assert.equal(musikFaktor(0, 0, [0, 0]), 1);
  assert.equal(musikFaktor(0, 16, [0, 0]), 0.2, "Tür zu");
  const nah = musikFaktor(0, 15, [1, 0]);
  const fern = musikFaktor(10, 17, [1, 0]);
  assert.ok(nah > 0.6 && nah < 1, `an der offenen Tür: ${nah}`);
  assert.ok(fern < nah && fern >= 0.2, "weiter weg leiser, nie unter dem Grundpegel");
  assert.equal(musikFaktor(0, 16, [0, 1]), 0.2, "die Hoftür hilft auf der Straße nicht");
  assert.ok(musikFaktor(-21.5, 9, [0, 1]) > 0.6);
  assert.equal(musikFaktor(-30, 5, [1, 0]), 0.2);
});
