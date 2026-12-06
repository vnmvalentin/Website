// npm test -- GardenGame — eingetippte Gold-Beträge im Dorf-Fenster (ui/goldBetrag.js)
import test from "node:test";
import assert from "node:assert/strict";
import { leseGoldBetrag } from "../ui/goldBetrag.js";

test("Einheiten wie in der Gold-Anzeige: k, Mio, Mrd, T", () => {
    assert.equal(leseGoldBetrag("12k"), 12_000);
    assert.equal(leseGoldBetrag("300 Mio"), 300_000_000);
    assert.equal(leseGoldBetrag("50 Mrd"), 50_000_000_000);
    assert.equal(leseGoldBetrag("2,5T"), 2_500_000_000_000);
    assert.equal(leseGoldBetrag("1 Billion"), 1_000_000_000_000);
    assert.equal(leseGoldBetrag("3 Milliarden"), 3_000_000_000);
});

test("Deutsche und schlichte Schreibweise", () => {
    assert.equal(leseGoldBetrag("1.000.000"), 1_000_000);
    assert.equal(leseGoldBetrag("1.500"), 1_500);
    assert.equal(leseGoldBetrag("2.5 Mrd"), 2_500_000_000);
    assert.equal(leseGoldBetrag("1.234,5 Mio"), 1_234_500_000);
    assert.equal(leseGoldBetrag("  750  "), 750);
});

test("Kein Betrag: leer, null, Unsinn, unbekannte Einheit", () => {
    for (const e of ["", "   ", "abc", "5 Äpfel", "1,2,3", "-5", "0", "0,4", "5 x"]) {
        assert.equal(leseGoldBetrag(e), null, `„${e}“`);
    }
    assert.equal(leseGoldBetrag(null), null);
    assert.equal(leseGoldBetrag(undefined), null);
});
