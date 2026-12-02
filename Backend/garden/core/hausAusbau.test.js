// node --test garden/core/hausAusbau.test.js
// Haus-Ausbau vom 22.11.2026: Anbau, Altäre statt Vitrine (samt Umstellung alter Spielstände), Wandbilder.
const test = require("node:test");
const assert = require("node:assert/strict");
const { kaufeWerkzeug, preisFuer, altarPreis, ALTAR_MAX, werkzeugVon } = require("./werkzeug");
const { ablageEinlagern, ablageAuslagern, ablageAllesEin } = require("./economy");
const reskins = require("./reskins");
const { runSchauplatzMigration, MARKE } = require("../migrations/schauplaetze");

const stueck = (id) => ({ id, seedId: "karotte", name: "Karotte", rarity: "COMMON", size: 10 });
const reich = () => ({ gold: 1e15, harvestedItems: [], vitrineItems: [], inventory: [], inventoryMaxSlots: 50 });

test("Altar: erst mit Anbau, Preis steigt mit jedem, höchstens ALTAR_MAX", () => {
    const st = reich();
    const ohne = kaufeWerkzeug(st, "altar");
    assert.equal(ohne.ok, false);
    assert.match(ohne.error, /Anbau/);
    assert.equal(kaufeWerkzeug(st, "anbau").ok, true);
    assert.equal(st.gold, 1e15 - 20_000_000);
    assert.equal(kaufeWerkzeug(st, "anbau").ok, false, "nur einmal");
    assert.equal(altarPreis(0), 2_000_000);
    assert.equal(altarPreis(1), 5_000_000);
    assert.ok(altarPreis(9) > 7_000_000_000 && altarPreis(9) < 8_000_000_000);
    let summe = 0;
    for (let i = 0; i < ALTAR_MAX; i++) {
        assert.equal(preisFuer(st, "altar"), altarPreis(i));
        const r = kaufeWerkzeug(st, "altar");
        assert.equal(r.ok, true, r.error);
        assert.equal(r.bezahlt, altarPreis(i));
        summe += r.bezahlt;
    }
    assert.equal(werkzeugVon(st).altare, ALTAR_MAX);
    assert.ok(summe > 12e9 && summe < 14e9, `alle zehn: ${summe}`);
    const mehr = kaufeWerkzeug(st, "altar");
    assert.equal(mehr.ok, false);
    assert.equal(werkzeugVon(st).altare, ALTAR_MAX);
});

test("Die Vitrine lässt sich nicht mehr kaufen", () => {
    const st = reich();
    assert.equal(kaufeWerkzeug(st, "vitrine").ok, false);
    assert.equal(st.gold, 1e15);
});

test("Auf jeden gekauften Altar passt genau ein Stück", () => {
    const st = reich();
    st.harvestedItems = [stueck("a"), stueck("b"), stueck("c")];
    const keiner = ablageEinlagern(st, "vitrine", "a");
    assert.equal(keiner.ok, false);
    assert.match(keiner.error, /Altar/);
    kaufeWerkzeug(st, "anbau");
    kaufeWerkzeug(st, "altar");
    kaufeWerkzeug(st, "altar");
    assert.equal(ablageEinlagern(st, "vitrine", "a").ok, true);
    assert.equal(ablageEinlagern(st, "vitrine", "b").ok, true);
    const voll = ablageEinlagern(st, "vitrine", "c");
    assert.equal(voll.ok, false);
    assert.match(voll.error, /2 Altäre/);
    assert.equal(st.vitrineItems.length, 2);
    assert.equal(ablageAuslagern(st, "vitrine", "a").ok, true);
    assert.equal(ablageAllesEin(st, "vitrine").bewegt, 1, "nur so viel, wie Altäre frei sind");
    assert.equal(st.vitrineItems.length, 2);
});

test("Umstellung: Vitrinen-Besitzer bekommen Anbau und Altäre für ihre Stücke, nichts geht verloren", () => {
    const viele = { toolInventory: { hasVitrine: true }, vitrineItems: Array.from({ length: 12 }, (_, i) => ({ ...stueck(`v${i}`), kategorie: "ernte" })), harvestedItems: [stueck("x")] };
    const wenige = { toolInventory: { hasVitrine: true }, vitrineItems: [stueck("v")] };
    const leer = { toolInventory: { hasVitrine: true }, vitrineItems: [] };
    const ohne = { toolInventory: { hasChest: true }, vitrineItems: [] };
    const farmen = new Map([["1", viele], ["2", wenige], ["3", leer], ["4", ohne]]);
    let gespeichert = 0;
    const r = runSchauplatzMigration(farmen, { scheduleFarmsSave: () => { gespeichert++; } });
    assert.equal(r.staende, 3);
    assert.equal(gespeichert, 1);

    assert.equal(viele.toolInventory.hasAnbau, true);
    assert.equal(viele.toolInventory.altare, ALTAR_MAX);
    assert.equal(viele.vitrineItems.length, ALTAR_MAX);
    assert.equal(viele.harvestedItems.length, 3, "zwei Stücke kamen zurück in den Rucksack");
    assert.equal(viele.harvestedItems[0].kategorie, undefined);
    assert.ok(viele.serverAenderungAb > 0, "der Browser lädt nach");

    assert.equal(wenige.toolInventory.altare, 2, "mindestens zwei Altäre");
    assert.equal(wenige.vitrineItems.length, 1);
    assert.equal(leer.toolInventory.altare, 2);
    assert.equal(ohne.toolInventory.hasAnbau, undefined);
    assert.equal(ohne.toolInventory.altare, undefined);
    for (const st of farmen.values()) assert.equal(st[MARKE], true);

    // Zweiter Lauf ändert nichts mehr
    const nochmal = runSchauplatzMigration(farmen, {});
    assert.equal(nochmal.staende, 0);
    assert.equal(viele.harvestedItems.length, 3);
});

test("Wandbilder: kaufen, aufhängen, wieder abnehmen", () => {
    const st = { gold: 1_000_000 };
    assert.ok(reskins.KATEGORIEN.includes("wandbild"));
    assert.equal(reskins.reskinKaufen(st, "wandbild", "sonnenblumen").ok, true);
    assert.equal(st.gold, 700_000);
    assert.equal(reskins.ausgeruesteteReskins(st).wandbild, "sonnenblumen");
    assert.equal(reskins.reskinKaufen(st, "wandbild", "wappen").ok, false, "zu teuer");
    assert.equal(reskins.reskinAusruesten(st, "wandbild", null).ok, true);
    assert.equal(reskins.ausgeruesteteReskins(st).wandbild, null);
    assert.equal(reskins.reskinAusruesten(st, "wandbild", "berge").ok, false, "nicht gekauft");
    // Preise steigen in der Reihenfolge des Katalogs
    const preise = reskins.katalogFuer("wandbild").map((e) => e.price);
    assert.deepEqual(preise, [...preise].sort((a, b) => a - b));
});

test("Neue Saat: Anbau, Altäre, die Stücke darauf und die Einrichtung bleiben", () => {
    const prestige = require("./prestige");
    const { xpFuerLevel, MAX_LEVEL } = require("./skills");
    const st = {
        gold: 5e12, goldGesamt: 3e12, xp: xpFuerLevel(MAX_LEVEL), stateVersion: 1,
        toolInventory: { hasAnbau: true, altare: 3, hasChest: true, hasAquarium: true, backpackLevel: 20 },
        vitrineItems: [stueck("a"), stueck("b"), stueck("c"), stueck("zuviel")], chestItems: [stueck("k")],
        hausLayout: { bett: { x: 40, y: 60 } },
    };
    assert.equal(prestige.neueSaat(st, 1000).ok, true);
    assert.equal(st.toolInventory.hasAnbau, true);
    assert.equal(st.toolInventory.altare, 3);
    assert.deepEqual(st.vitrineItems.map((i) => i.id), ["a", "b", "c"], "nie mehr Stücke als Altäre");
    assert.deepEqual(st.hausLayout, { bett: { x: 40, y: 60 } });
    // Der Rest wird wie bisher zurückgesetzt
    assert.equal(st.toolInventory.hasChest, false);
    assert.equal(st.toolInventory.backpackLevel, 0);
    assert.deepEqual(st.chestItems, []);
});

test("Einrichtung: umstellen, wegräumen nur gekaufte Möbel, zurücksetzen, Sicht für Besucher", () => {
    const haus = require("./haus");
    const st = { gold: 10_000_000 };
    assert.equal(haus.stellen(st, "bett", { x: 40.4, y: 60.6 }).ok, true);
    assert.deepEqual(st.hausLayout.bett, { x: 40, y: 61 });
    assert.equal(haus.stellen(st, "altar3", { x: 250, y: 30 }).ok, true);
    assert.equal(haus.stellen(st, "bett", { x: 999, y: 10 }).ok, false, "außerhalb des Raums");
    assert.equal(haus.stellen(st, "bett", { x: "a", y: 10 }).ok, false);
    assert.equal(haus.stellen(st, "gibtsnicht", { x: 10, y: 60 }).ok, false);
    assert.equal(haus.stellen(st, "bett", { weg: true }).ok, false, "feste Möbel lassen sich nicht wegräumen");
    assert.equal(haus.stellen(st, "sofa", { x: 80, y: 60 }).ok, false, "nicht gekauft");
    assert.equal(reskins.reskinKaufen(st, "moebel", "sofa").ok, true);
    assert.equal(st.gold, 7_000_000);
    assert.equal(haus.stellen(st, "sofa", { x: 80, y: 60 }).ok, true);
    assert.equal(haus.stellen(st, "sofa", { weg: true }).ok, true);
    const sicht = haus.ansicht(st);
    assert.deepEqual(sicht.moebel, ["sofa"]);
    assert.deepEqual(sicht.layout.sofa, { weg: true });
    assert.deepEqual(sicht.layout.bett, { x: 40, y: 61 });
    assert.equal(haus.zuruecksetzen(st).ok, true);
    assert.deepEqual(haus.ansicht(st).layout, {});
    // Möbelpreise steigen in der Reihenfolge des Katalogs
    const preise = reskins.katalogFuer("moebel").map((e) => e.price);
    assert.deepEqual(preise, [...preise].sort((a, b) => a - b));
});

test("Fischzimmer: Plätze links vom Wohnraum sind erlaubt, das Aquarium bleibt bei Neuer Saat, Besucher bekommen die Bilder", () => {
    const haus = require("./haus");
    const prestige = require("./prestige");
    const { xpFuerLevel, MAX_LEVEL } = require("./skills");
    const st = { gold: 1_000_000 };
    assert.equal(haus.stellen(st, "bett", { x: -100, y: 70 }).ok, true, "im Fischzimmer");
    assert.equal(haus.stellen(st, "bett", { x: -haus.LINKS - 1, y: 70 }).ok, false, "links außerhalb");
    reskins.reskinKaufen(st, "wandbild", "sonnenblumen");
    assert.deepEqual(haus.ansicht(st).bilder, ["sonnenblumen"]);
    const alt = { gold: 5e12, goldGesamt: 3e12, xp: xpFuerLevel(MAX_LEVEL), toolInventory: { hasAquarium: true, hasChest: true }, aquarium: [{ instanceId: "f" }] };
    assert.equal(prestige.neueSaat(alt, 1000).ok, true);
    assert.equal(alt.toolInventory.hasAquarium, true);
    assert.equal(alt.toolInventory.hasChest, false);
    assert.equal(alt.aquarium.length, 1);
});
