// npm test -- GardenGame — Dorf: persönliche Wirkung im Browser (engine/dorfMitbau.js),
// Spiegel von persoenlich() in Backend garden/core/dorfWirkung.js
import test from "node:test";
import assert from "node:assert/strict";
import { persoenlicheDorfWirkung } from "../engine/dorfMitbau.js";

const WIRKUNG = { verkauf: 1.1, wuchs: 0.15, fischGlueckNachts: 1, vorrat: 2, nachfrageExtra: 2, mondschein: 0.1 };
const MITBAU = { ab: 1e9, anteilOhne: 0.5 };
const nah = (a, b) => Math.abs(a - b) < 1e-9;

test("Mitbauer voll, sonst halb — je Gebäude", () => {
    const ohne = persoenlicheDorfWirkung(WIRKUNG, { muehle: false }, MITBAU);
    assert.ok(nah(ohne.verkauf, 1.05));
    assert.ok(nah(ohne.wuchs, 0.075));
    assert.ok(nah(ohne.fischGlueckNachts, 0.5));
    const mit = persoenlicheDorfWirkung(WIRKUNG, { muehle: true, gewaechshaus: true, leuchtturm: false }, MITBAU);
    assert.ok(nah(mit.verkauf, 1.1));
    assert.ok(nah(mit.wuchs, 0.15));
    assert.ok(nah(mit.fischGlueckNachts, 0.5), "Leuchtturm getrennt");
});

test("Welt-Vorteile bleiben gleich; ohne Angaben vom Server gilt halb", () => {
    const w = persoenlicheDorfWirkung(WIRKUNG, null, null);
    assert.equal(w.vorrat, 2);
    assert.equal(w.nachfrageExtra, 2);
    assert.equal(w.mondschein, 0.1);
    assert.ok(nah(w.wuchs, 0.075));
    assert.equal(persoenlicheDorfWirkung(null, { muehle: true }, MITBAU), null);
});
