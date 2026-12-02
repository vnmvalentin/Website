// npm test -- Partykeller — Runde 17: Abfahrt nach unten (flug.js), einzelne Töne (toene.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FLUG, UNTEN, flugJetzt } from "../flug.js";
import { TON_GRUPPEN, sauberToene, tonKarte } from "../toene.js";

test("Abfahrt: dieselbe Zeitleiste wie „Dach auf“, nur nach unten — das Dach bleibt zu", () => {
  const ab = 1_000_000;
  const oben = flugJetzt({ ab, runter: null }, ab + 20_000);
  const unten = flugJetzt({ ab, runter: null, unten: true }, ab + 20_000);
  assert.equal(oben.unten, undefined);
  assert.ok(oben.hoehe > FLUG.hoch - 1 && oben.offen === 1);
  assert.equal(unten.unten, true);
  assert.equal(unten.offen, 0);
  assert.ok(Math.abs(unten.hoehe + UNTEN.tief) < 1.5, `unten auf voller Tiefe: ${unten.hoehe}`);
  // gleiche Abschnitte: Zähler, Sperre, Geländer
  for (const t of [3, 7.5, 9, 12, 20]) {
    const a = flugJetzt({ ab, runter: null }, ab + t * 1000);
    const b = flugJetzt({ ab, runter: null, unten: true }, ab + t * 1000);
    assert.equal(b.gesperrt, a.gesperrt, `gesperrt bei ${t}`);
    assert.equal(b.zaehler, a.zaehler, `Zähler bei ${t}`);
    assert.equal(b.gelaender, a.gelaender, `Geländer bei ${t}`);
  }
});

test("Abfahrt: die Tiefe springt nie und endet wieder bei 0", () => {
  const ab = 0;
  const runter = 30_000;
  let alt = 0;
  for (let ms = 0; ms < 60_000; ms += 50) {
    const st = flugJetzt({ ab, runter, unten: true }, ms);
    const h = st ? st.hoehe : 0;
    assert.ok(h <= 0.001, `nie über dem Boden: ${h}`);
    assert.ok(Math.abs(h - alt) < 1.5, `Sprung bei ${ms} ms: ${alt} → ${h}`);
    alt = h;
  }
  assert.equal(flugJetzt({ ab, runter, unten: true }, 60_000), null);
});

test("Einzelne Töne: Feuerwerk und Dachmotor stehen von Haus aus leiser; Unsinn wird zur Vorgabe", () => {
  const vorgabe = sauberToene(null);
  assert.ok(vorgabe.feuerwerk < 60 && vorgabe.dach < 60);
  assert.equal(vorgabe.trinken, 100);
  assert.deepEqual(sauberToene({ feuerwerk: 250, dach: -4, hicks: "laut", fremd: 3 }), { ...vorgabe, feuerwerk: 100, dach: 0 });
  assert.equal(sauberToene({ dach: 0 }).dach, 0, "ganz aus bleibt aus");
});

test("Einzelne Töne: jede Aufnahme gehört zu genau einer Gruppe und bekommt deren Faktor", () => {
  const alle = TON_GRUPPEN.flatMap((g) => g.aufnahmen);
  assert.equal(new Set(alle).size, alle.length, "keine Aufnahme doppelt");
  const karte = tonKarte({ feuerwerk: 25, dach: 0 });
  assert.equal(karte["feuerwerk-knall"], 0.25);
  assert.equal(karte["feuerwerk-whiz"], 0.25);
  assert.equal(karte["dach-motor"], 0);
  assert.equal(karte["schluck-1"], 1);
});

test("Umlauf um den Kern: beginnt erst unten, läuft sanft an und dann gleichmäßig — nie rückwärts", async () => {
  const { UMLAUF, umlaufWinkel } = await import("../flug.js");
  assert.equal(umlaufWinkel(0), 0);
  assert.equal(umlaufWinkel(UMLAUF.ab), 0);
  assert.equal(umlaufWinkel(NaN), 0);
  let alt = 0;
  for (let s = UMLAUF.ab; s < UMLAUF.ab + 120; s += 0.05) {
    const w = umlaufWinkel(s);
    assert.ok(w >= alt && w - alt < 0.01, `bei ${s}: ${alt} → ${w}`);
    alt = w;
  }
  // nach dem Anlauf: eine volle Runde je UMLAUF.runde Sekunden
  const a = umlaufWinkel(UMLAUF.ab + UMLAUF.anlauf + 10);
  const b = umlaufWinkel(UMLAUF.ab + UMLAUF.anlauf + 10 + UMLAUF.runde);
  assert.ok(Math.abs(b - a - Math.PI * 2) < 1e-9);
});

test("Wal: springt alle 50 s für 10 s, das erste Mal bei Sekunde 27 — und nicht mehr, wenn es hinaufgeht", async () => {
  const { WAL, walStand } = await import("../flug.js");
  assert.equal(walStand(WAL.ab - 0.1), null);
  assert.deepEqual(walStand(WAL.ab), { nr: 0, p: 0 });
  assert.equal(walStand(WAL.ab + WAL.dauer / 2).p, 0.5);
  assert.equal(walStand(WAL.ab + WAL.dauer + 0.1), null);
  assert.equal(walStand(WAL.ab + WAL.alle + 1).nr, 1);
  // die Fläche fährt gleich wieder hinauf: kein neuer Sprung mehr
  assert.equal(walStand(WAL.ab + WAL.alle + 1, WAL.ab + WAL.alle), null);
  assert.equal(walStand(NaN), null);
});
