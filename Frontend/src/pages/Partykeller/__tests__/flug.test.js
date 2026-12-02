// npm test -- Partykeller — „Dach auf“ (flug.js): Zeitleiste von Dach, Höhe und Sperre, Landen auf Wunsch des DJs,
// Plan des Feuerwerks, Drohnen-Schau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DROHNEN, DROHNEN_BILD_S, DROHNEN_WECHSEL_S, FEUERWERK_SCHLEIFE_S, FLUG, FLUG_ENDE_S, FLUG_MAX_S, drohnenBilder, drohnenStand, feuerwerkPlan, flugJetzt, flugStand } from "../flug.js";

const RUNTER = [FLUG_MAX_S, 40, FLUG.steigen[1], 22.37];

test("Vor dem Start und nach dem Ende läuft nichts", () => {
  assert.equal(flugStand(-0.1), null);
  assert.equal(flugStand(FLUG_MAX_S + FLUG_ENDE_S), null);
  assert.equal(flugStand(NaN), null);
  assert.equal(flugJetzt(null, 5000), null);
  assert.equal(flugJetzt({ ab: 1000 }, 3000).sek, 2);
  assert.equal(flugJetzt({ ab: 1000, runter: 31000 }, 1000 + (30 + FLUG_ENDE_S) * 1000 + 1), null, "nach dem Landen ist früher Schluss");
  assert.equal(flugJetzt({ ab: 1000, runter: 31000 }, 20000).runter, 30);
});

test("Am Anfang und am Ende ist das Dach zu und die Fläche am Boden", () => {
  for (const r of RUNTER) {
    for (const sek of [0, Math.max(r, FLUG.steigen[1]) + FLUG_ENDE_S - 0.001]) {
      const s = flugStand(sek, r);
      assert.ok(s.offen < 0.001 && s.hoehe === 0 && !s.gesperrt && s.gelaender < 0.001, `runter ${r}, bei ${sek}`);
    }
  }
});

test("Die Fläche hebt erst ab, wenn das Dach ganz offen ist, und es schließt erst nach der Landung", () => {
  for (const r of RUNTER) {
    for (let sek = 0; sek < r + FLUG_ENDE_S; sek += 0.05) {
      const s = flugStand(sek, r);
      if (s && s.hoehe > 0.01) assert.ok(s.offen > 0.97, `runter ${r}, bei ${sek.toFixed(2)} s: Höhe ${s.hoehe.toFixed(2)}, Dach ${s.offen.toFixed(2)}`);
    }
  }
});

test("Solange die Fläche schwebt, ist ihr Rand gesperrt und das Geländer oben", () => {
  for (const r of RUNTER) {
    for (let sek = 0; sek < r + FLUG_ENDE_S; sek += 0.05) {
      const s = flugStand(sek, r);
      if (s && s.hoehe > 0.001) assert.ok(s.gesperrt && s.gelaender > 0.999, `runter ${r}, bei ${sek.toFixed(2)} s`);
    }
  }
  assert.equal(flugStand(FLUG.steigen[0] - 0.5).gesperrt, false, "bis zum Abheben kommt man noch hinauf");
});

test("Die Höhe springt nie und erreicht die Schwebehöhe — egal wann der DJ landet", () => {
  for (const r of RUNTER) {
    let vorher = 0;
    let hoechste = 0;
    for (let sek = 0; sek < Math.max(r, FLUG.steigen[1]) + FLUG_ENDE_S; sek += 0.02) {
      const h = flugStand(sek, r).hoehe;
      assert.ok(Math.abs(h - vorher) < 0.08, `runter ${r}: Sprung bei ${sek.toFixed(2)} s: ${vorher.toFixed(3)} → ${h.toFixed(3)}`);
      vorher = h;
      hoechste = Math.max(hoechste, h);
    }
    assert.ok(hoechste > FLUG.hoch - 0.2 && hoechste < FLUG.hoch + 0.2, `runter ${r}: ${hoechste}`);
  }
});

test("Landen: „oben“ gilt vom Ende des Steigens bis zum Landen; zu früh gedrückt wartet es das Steigen ab", () => {
  assert.equal(flugStand(FLUG.steigen[1] - 0.1, 60).oben, false);
  assert.equal(flugStand(30, 60).oben, true);
  assert.equal(flugStand(60.1, 60).oben, false);
  assert.equal(flugStand(12, 5).runter, FLUG.steigen[1], "nicht mitten im Steigen wieder hinunter");
  assert.ok(flugStand(FLUG.steigen[1] - 0.01, 5).hoehe > FLUG.hoch - 0.1);
});

test("Der Zähler läuft bis zum Abheben herunter", () => {
  assert.equal(flugStand(0).zaehler, FLUG.steigen[0]);
  assert.ok(Math.abs(flugStand(FLUG.steigen[0] - 1).zaehler - 1) < 1e-9);
  assert.equal(flugStand(FLUG.steigen[0]).zaehler, null);
});

test("Feuerwerk: für alle derselbe Plan, nie im Haus, das Finale dichter als die Schleife", () => {
  const a = feuerwerkPlan();
  assert.deepEqual(a, feuerwerkPlan());
  assert.ok(a.schleife.length > 40 && a.schleife.length < 80, `${a.schleife.length} Raketen je Runde`);
  for (const r of [...a.schleife, ...a.finale]) {
    // wer im Haus startet, platzt hoch über dem Dach; alle anderen starten draußen
    const imHaus = Math.abs(r.x) < 20 && Math.abs(r.z) < 14;
    assert.ok(!imHaus || r.y1 >= 40, `Rakete bei ${r.x.toFixed(1)} / ${r.z.toFixed(1)} platzt auf ${r.y1.toFixed(1)}`);
    assert.ok(r.y1 > 20, "über den Dächern");
  }
  for (const r of a.schleife) assert.ok(r.t >= 0 && r.t < FEUERWERK_SCHLEIFE_S);
  assert.ok(a.finale.length / 4.6 > (a.schleife.length / FEUERWERK_SCHLEIFE_S) * 2, "im Finale mehr als doppelt so viele je Sekunde");
});

test("Drohnen: jedes Bild hat gleich viele Punkte im Feld; sie stehen und wechseln der Reihe nach", () => {
  const bilder = drohnenBilder();
  assert.ok(bilder.length >= 3);
  for (const b of bilder) {
    assert.equal(b.punkte.length, DROHNEN, b.name);
    for (const [x, y] of b.punkte) assert.ok(Math.abs(x) <= 1.05 && Math.abs(y) <= 1.2 && Number.isFinite(x + y), `${b.name}: ${x} / ${y}`);
  }
  assert.deepEqual(drohnenStand(0, 4), { von: 0, nach: 0, anteil: 0 });
  const mitte = drohnenStand(DROHNEN_BILD_S + DROHNEN_WECHSEL_S / 2, 4);
  assert.deepEqual([mitte.von, mitte.nach], [0, 1]);
  assert.ok(Math.abs(mitte.anteil - 0.5) < 1e-9);
  const dauer = DROHNEN_BILD_S + DROHNEN_WECHSEL_S;
  assert.deepEqual(drohnenStand(dauer * 4 + 0.1, 4), { von: 0, nach: 0, anteil: 0 }, "nach dem letzten Bild wieder das erste");
});
