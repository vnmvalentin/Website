// Hüte aus dem Laden der Website (core/reskins.js: Einträge mit `laden`, Spur D 18.11.2026): frei mit dem Kauf im Laden,
// weg nach einer Erstattung, nie für Gold. Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const { RESKIN_KATALOG, gleicheLadenAb, reskinKaufen, reskinAusruesten, reskinUebersicht } = require("./reskins");
const { ARTIKEL } = require("../../laden/katalog");

const LADEN_HUETE = RESKIN_KATALOG.hut.filter((e) => e.laden);

test("Jeder Laden-Hut ist ein Artikel der Farm im Laden-Katalog, ohne Goldpreis", () => {
    assert.ok(LADEN_HUETE.length >= 2);
    for (const e of LADEN_HUETE) {
        const a = ARTIKEL.find((x) => x.id === e.laden);
        assert.ok(a, `${e.laden} fehlt im Laden`);
        assert.equal(a.spiel, "garden");
        assert.equal(e.price, null);
    }
});

test("Für Gold nicht zu haben; frei nach dem Kauf im Laden, dann anlegbar", () => {
    const state = { gold: 1e12 };
    const hut = LADEN_HUETE[0];
    assert.equal(reskinKaufen(state, "hut", hut.id).ok, false);
    assert.equal(state.gold, 1e12, "kein Gold abgebucht");
    assert.equal(reskinAusruesten(state, "hut", hut.id).ok, false, "vor dem Kauf nicht anlegbar");

    assert.equal(gleicheLadenAb(state, (id) => id === hut.laden), true);
    assert.equal(gleicheLadenAb(state, (id) => id === hut.laden), false, "zweimal: nichts Neues");
    assert.equal(reskinAusruesten(state, "hut", hut.id).ok, true);
    const ansicht = reskinUebersicht(state);
    assert.equal(ansicht.katalog.hut.find((e) => e.id === hut.id).gekauft, true);
    assert.equal(ansicht.ausgeruestet.hut, hut.id);
});

test("Erstattet: Hut weg und abgelegt; Laden nicht erreichbar: nichts ändert sich", () => {
    const state = {};
    const hut = LADEN_HUETE[1];
    gleicheLadenAb(state, () => true);
    reskinAusruesten(state, "hut", hut.id);
    assert.equal(gleicheLadenAb(state, () => null), false, "unbekannt: bleibt");
    assert.equal(state.reskins.ausgeruestet.hut, hut.id);
    assert.equal(gleicheLadenAb(state, () => false), true);
    assert.equal(state.reskins.gekauft.hut.includes(hut.id), false);
    assert.equal(state.reskins.ausgeruestet.hut, null);
    // Gold-Hüte bleiben vom Abgleich unberührt
    state.reskins.gekauft.hut.push("muetze");
    gleicheLadenAb(state, () => false);
    assert.ok(state.reskins.gekauft.hut.includes("muetze"));
});

test("Deko-Pakete bringen je einen Schuppen und einen Briefkasten mit, deren Bild es gibt", () => {
    const fs = require("node:fs");
    const path = require("node:path");
    const PAKETE = ["spuk", "feen", "lava", "schrott", "tiefsee", "galaxie"];
    for (const kat of ["shed", "mailbox"]) {
        const aus = RESKIN_KATALOG[kat].filter((e) => e.laden);
        assert.deepEqual(aus.map((e) => e.laden).sort(), PAKETE.map((p) => `gf-deko-${p}`).sort(), kat);
        for (const e of aus) {
            assert.equal(e.price, null);
            assert.ok(ARTIKEL.some((a) => a.id === e.laden), `${e.laden} fehlt im Laden`);
            assert.ok(fs.existsSync(path.join(__dirname, "../../../Frontend/public", e.image)), `Bild fehlt: ${e.image}`);
            // Der Laden nennt das Stück beim selben Namen (laden/katalog.js DEKO_GEBAEUDE) — im Inhalt und als Nachtrag
            const a = ARTIKEL.find((x) => x.id === e.laden);
            assert.ok(a.inhalt.some((z) => z.de.includes(`„${e.name}“`) && z.bild === e.image), `${e.laden}: „${e.name}“ fehlt im Inhalt`);
            assert.ok(a.nachtrag[0].zeilen.some((z) => z.de.includes(`„${e.name}“`)), `${e.laden}: „${e.name}“ fehlt im Nachtrag`);
        }
    }
    // Wer das Paket besitzt, kann beides anlegen; für Gold gibt es sie nicht
    const state = { gold: 1e12 };
    assert.equal(reskinKaufen(state, "shed", "paket_lava").ok, false);
    assert.equal(reskinAusruesten(state, "shed", "paket_lava").ok, false);
    assert.equal(gleicheLadenAb(state, (id) => id === "gf-deko-lava"), true);
    assert.equal(reskinAusruesten(state, "shed", "paket_lava").ok, true);
    assert.equal(reskinAusruesten(state, "mailbox", "paket_lava").ok, true);
    assert.equal(reskinAusruesten(state, "mailbox", "paket_feen").ok, false, "anderes Paket nicht");
    assert.equal(state.gold, 1e12);
});

test("Fellmuster aus dem Laden: tragen darf sie nur, wer sie gekauft hat; nach dem Abgleich stehen sie im Stand", () => {
    const { FELLMUSTER, ALLE_SKINS, istFreigeschaltet } = require("./wardrobe");
    assert.ok(FELLMUSTER.length >= 8);
    assert.deepEqual(RESKIN_KATALOG.fell.map((e) => e.laden), FELLMUSTER.map((f) => f.laden));
    for (const f of FELLMUSTER) assert.equal(ARTIKEL.find((x) => x.id === f.laden)?.spiel, "garden", f.laden);
    const siam = ALLE_SKINS.find((s) => s.id === "siam");
    const state = {};
    assert.equal(istFreigeschaltet(siam.skin, 50, null, state.reskins?.gekauft?.fell), false, "ohne Kauf");
    assert.equal(gleicheLadenAb(state, (id) => id === "gf-fell-siam"), true);
    assert.deepEqual(state.reskins.gekauft.fell, ["siam"]);
    assert.equal(istFreigeschaltet(siam.skin, 1, null, state.reskins.gekauft.fell), true, "mit Kauf, ohne Level");
    assert.equal(istFreigeschaltet(ALLE_SKINS.find((s) => s.id === "panda").skin, 1, null, state.reskins.gekauft.fell), false);
    assert.equal(gleicheLadenAb(state, () => false), true, "erstattet");
    assert.equal(istFreigeschaltet(siam.skin, 1, null, state.reskins.gekauft.fell), false);
    assert.equal(reskinKaufen({ gold: 1e12 }, "fell", "siam").ok, false, "nie für Gold");
});

test("Besondere Kostüme und Tier-Themen aus dem Laden: frei nur mit Kauf, das Thema lässt sich an- und ablegen", () => {
    const { LADEN_KOSTUEME, ALLE_SKINS, istFreigeschaltet } = require("./wardrobe");
    const { ausgeruesteteReskins } = require("./reskins");
    assert.deepEqual(RESKIN_KATALOG.kostuem.map((e) => e.laden), LADEN_KOSTUEME.map((k) => k.laden));
    for (const e of [...RESKIN_KATALOG.kostuem, ...RESKIN_KATALOG.tierthema]) assert.equal(ARTIKEL.find((x) => x.id === e.laden)?.spiel, "garden", e.laden);
    const state = {};
    const paladin = ALLE_SKINS.find((s) => s.id === "paladin");
    const besitz = () => [...(state.reskins?.gekauft?.fell || []), ...(state.reskins?.gekauft?.kostuem || [])];
    assert.equal(istFreigeschaltet(paladin.skin, 50, null, besitz()), false);
    assert.equal(reskinAusruesten(state, "tierthema", "lava").ok, false, "Thema vor dem Kauf nicht anlegbar");
    gleicheLadenAb(state, (id) => id === "gf-kostuem-paladin" || id === "gf-tiere-lava");
    assert.equal(istFreigeschaltet(paladin.skin, 1, null, besitz()), true);
    assert.equal(reskinAusruesten(state, "tierthema", "lava").ok, true);
    assert.equal(ausgeruesteteReskins(state).tierthema, "lava", "die Nachbarn bekommen das Thema mit");
    assert.equal(reskinAusruesten(state, "tierthema", "eis").ok, false, "anderes Thema nicht gekauft");
    gleicheLadenAb(state, () => false);
    assert.equal(ausgeruesteteReskins(state).tierthema, null, "erstattet: Thema abgelegt");
});
