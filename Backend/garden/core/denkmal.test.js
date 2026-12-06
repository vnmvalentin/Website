// Tests für das Hof-Denkmal (core/denkmal.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const d = require("./denkmal");
const { neueSaat } = require("./prestige");

/** Spielstand mit Gold und geernteten Sorten (Ernten je Sorte). */
function stand(gold, ernten = { karotte: 5 }) {
    const logbuch = {};
    for (const [id, n] of Object.entries(ernten)) logbuch[id] = { anzahl: n };
    return { gold, logbuch };
}

test("Preise: 100 Mio, dann je Stufe ×1,6, auf drei Stellen gerundet", () => {
    assert.equal(d.denkmalPreis(1), 100_000_000);
    assert.equal(d.denkmalPreis(2), 160_000_000);
    assert.equal(d.denkmalPreis(3), 256_000_000);
    assert.equal(d.denkmalPreis(0), Infinity);
    for (let s = 2; s <= 40; s++) {
        const p = d.denkmalPreis(s);
        assert.ok(p > d.denkmalPreis(s - 1), `Stufe ${s} teurer als ${s - 1}`);
        assert.ok(String(p).replace(/0+$/, "").length <= 3 || p > Number.MAX_SAFE_INTEGER, `${p} nicht glatt`);
        const roh = 1e8 * Math.pow(1.6, s - 1);
        assert.ok(Math.abs(p / roh - 1) < 0.01, `Stufe ${s} weicht ab`);
    }
});

test("Material wechselt alle fünf Stufen, Sternenstaub bleibt", () => {
    const name = (s) => d.DENKMAL_MATERIALIEN[d.denkmalMaterialIndex(s)]?.id ?? null;
    assert.equal(name(0), null);
    assert.equal(name(1), "holz");
    assert.equal(name(5), "holz");
    assert.equal(name(6), "stein");
    assert.equal(name(11), "bronze");
    assert.equal(name(16), "gold");
    assert.equal(name(21), "kristall");
    assert.equal(name(26), "sternenstaub");
    assert.equal(name(500), "sternenstaub");
    assert.deepEqual([1, 2, 5, 6, 10, 26, 29, 30, 31, 99].map(d.denkmalWuchs), [1, 2, 5, 1, 5, 1, 4, 5, 5, 5]);
    assert.equal(d.denkmalNaechstesMaterialAb(1), 6);
    assert.equal(d.denkmalNaechstesMaterialAb(7), 11);
    assert.equal(d.denkmalNaechstesMaterialAb(26), null);
});

test("Bauen bucht das Gold ab und nimmt die meistgeerntete Sorte", () => {
    const s = stand(300_000_000, { karotte: 5, tomate: 40, spinat: 2 });
    const r = d.bauen(s, 1000);
    assert.equal(r.ok, true);
    assert.equal(r.preis, 100_000_000);
    assert.equal(r.materialNeu, true);
    assert.equal(s.gold, 200_000_000);
    assert.deepEqual(s.denkmal, { stufe: 1, frucht: "tomate", ausgegeben: 100_000_000, erreichtAm: 1000 });

    const r2 = d.bauen(s, 2000);
    assert.equal(r2.ok, true);
    assert.equal(r2.materialNeu, false);
    assert.equal(s.gold, 40_000_000);
    assert.equal(s.denkmal.stufe, 2);
    assert.equal(s.denkmal.ausgegeben, 260_000_000);

    const r3 = d.bauen(s, 3000);
    assert.equal(r3.ok, false);
    assert.match(r3.error, /Gold/);
    assert.equal(s.gold, 40_000_000, "bei Absage nichts abgebucht");
    assert.equal(s.denkmal.stufe, 2);
});

test("Ohne geerntete Frucht gibt es kein Denkmal", () => {
    const s = { gold: 1e12, logbuch: {} };
    const r = d.bauen(s);
    assert.equal(r.ok, false);
    assert.equal(s.gold, 1e12);
    assert.equal(s.denkmal, undefined);
});

test("Frucht wählen: nur Geerntetes, jederzeit, auch vor dem ersten Bau", () => {
    const s = stand(1e9, { karotte: 5, tomate: 1 });
    assert.equal(d.ansicht(s).frucht, "karotte", "Vorschlag = meistgeerntet");
    assert.equal(d.fruchtWaehlen(s, "erdbeere").ok, false, "nie geerntet");
    assert.equal(d.fruchtWaehlen(s, "gibtsnicht").ok, false);
    assert.equal(d.fruchtWaehlen(s, "tomate").ok, true);
    assert.equal(d.ansicht(s).stufe, 0);
    assert.equal(d.fuerBesucher(s), null, "Besucher sehen erst ein gebautes Denkmal");
    d.bauen(s);
    assert.equal(s.denkmal.frucht, "tomate", "Wahl bleibt beim Bauen");
    assert.deepEqual(d.fuerBesucher(s), { stufe: 1, frucht: "tomate" });
    assert.equal(s.gold, 9e8, "Wählen kostet nichts");
});

test("Neue Saat lässt das Denkmal stehen", () => {
    const s = stand(1e12, { karotte: 5 });
    s.xp = 1e12;
    s.goldGesamt = 1e13;
    d.bauen(s);
    d.bauen(s);
    const vorher = { ...s.denkmal };
    const r = neueSaat(s);
    assert.equal(r.ok, true, r.error);
    assert.deepEqual(s.denkmal, vorher);
});
