// Dachterrasse (Runde 55): Plätze, Aufgaben beim Flaschendrehen, Marshmallow-Stufen
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUFGABEN, DACH_RUNDE, DACH_SITZE, FEUERSCHALE, MARSH, MARSH_DOSE, RAMPE, TELESKOP, aufgabeText, marshRoest, marshStufe } from "../dachSpiele.js";
import { DACH, DACH_HINDERNISSE, OBEN } from "../ebenen.js";
import { FLASCHEN, SITZE } from "../bar.js";

const inRechteck = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

test("Plätze auf dem Dach: acht Kissen in der Runde, sechs auf den Bänken; hinten an SITZE, Ebene Dach", () => {
  assert.equal(DACH_SITZE.filter((s) => s.ecke === DACH_RUNDE.ecke).length, 8);
  assert.equal(DACH_SITZE.filter((s) => s.feuer).length, 6);
  assert.deepEqual(SITZE.slice(-DACH_SITZE.length), DACH_SITZE);
  for (const s of DACH_SITZE) assert.equal(s.e, 3);
  // die Flasche der Runde liegt in der Mitte der Kissen
  assert.deepEqual([FLASCHEN[DACH_RUNDE.ecke].x, FLASCHEN[DACH_RUNDE.ecke].z], [DACH_RUNDE.x, DACH_RUNDE.z]);
  // jedes Kissen schaut zur Flasche, jede Bank zum Feuer
  for (const s of DACH_SITZE) {
    const ziel = s.feuer ? FEUERSCHALE : DACH_RUNDE;
    const soll = Math.atan2(ziel.x - s.x, ziel.z - s.z);
    const diff = Math.abs(((s.r - soll + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    assert.ok(diff < 0.01, `Blick von ${s.x}/${s.z}`);
  }
});

test("Aufstehen auf dem Dach: man steht auf der Terrasse und nicht in einem Hindernis", () => {
  const flaeche = OBEN[3];
  for (const s of DACH_SITZE) {
    assert.ok(inRechteck(s.ab, { x0: flaeche.x0 - 0.01, x1: flaeche.x1 + 0.01, z0: flaeche.z0 - 0.01, z1: flaeche.z1 + 0.01 }), `ab ${s.ab.x}/${s.ab.z}`);
    for (const h of DACH_HINDERNISSE) assert.ok(!inRechteck(s.ab, h), `ab ${s.ab.x}/${s.ab.z} steckt in ${JSON.stringify(h)}`);
  }
  // Dose, Teleskop, Rampe stehen auf der Terrasse
  for (const p of [MARSH_DOSE, TELESKOP, RAMPE, FEUERSCHALE, DACH_RUNDE]) assert.ok(p.x > DACH.x0 && p.x < DACH.x1 && p.z > DACH.z0 && p.z < DACH.z1);
});

test("Flaschendrehen: jede Aufgabe nennt die Person, auf die die Flasche zeigt", () => {
  for (let i = 0; i < AUFGABEN.length; i += 1) {
    const t = aufgabeText(i, "Ben", "Anna");
    assert.ok(t.includes("Ben"), t);
    assert.ok(!t.includes("{"), t);
  }
  assert.equal(aufgabeText(999, "Ben", "Anna"), "");
});

test("Marshmallow: roh, goldbraun, verbrannt; über dem Feuer zählt höchstens MARSH.maxHalt am Stück", () => {
  assert.deepEqual([0, 3.4, 3.5, 8.4, 8.5, 20].map(marshStufe), [0, 0, 1, 1, 2, 2]);
  assert.equal(marshRoest({ roest: 2, halt: null }, 99_999), 2);
  assert.equal(marshRoest({ roest: 1, halt: 10_000 }, 13_000), 4);
  assert.equal(marshRoest({ roest: 0, halt: 1000 }, 10 * 60 * 1000), MARSH.maxHalt);
});
