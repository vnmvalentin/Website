// Tests für das Admin-Menü der Farm (garden/admin.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const { wendeAn } = require("./admin");
const wb = require("./world/wettbewerb");

const T = Date.UTC(2026, 11, 4, 20); // Freitag 4.12.2026, Woche 47
const W = wb.wocheVon(T).index;

test("Wettbewerb: Rekord der laufenden Woche setzen, Meldung nennt Sorte, Größe und Zeit", () => {
    const state = { twitchLogin: "a", wettbewerb: { [W]: { groesse: 88.4, at: T - 1000, skala: 2 } } };
    const r = wendeAn(state, { op: "wettbewerb", groesse: 99.9, at: Date.UTC(2026, 11, 1, 13, 3) }, {}, T);
    assert.equal(r.ok, true);
    assert.deepEqual(state.wettbewerb[W], { groesse: 99.9, at: Date.UTC(2026, 11, 1, 13, 3) });
    assert.match(r.info, /^Wettbewerb .+: Rekord 99,9, geerntet Di\., 01\.12\., 14:03$/);
});

test("Wettbewerb: ungültige Größe wird abgelehnt und ändert nichts", () => {
    const state = { wettbewerb: { [W]: { groesse: 70, at: T - 1000 } } };
    const r = wendeAn(state, { op: "wettbewerb", groesse: 120 }, {}, T);
    assert.equal(r.ok, false);
    assert.equal(r.status, 400);
    assert.equal(state.wettbewerb[W].groesse, 70);
});
