// Tests für die Meisterschaft je Sorte (core/meisterschaft.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const m = require("./meisterschaft");
const { SEED_CATALOGUE } = require("./catalogue");
const { harvestCell } = require("./economy");
const { ranglisten } = require("../world/ranglisten");

const KAT = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
const p = (id) => KAT.get(id);
/** Meister-Ernten, ab denen Stufe `stufe` (1–5) gilt. */
const ab = (id, stufe) => m.meisterSchwellen(p(id)).stufen[stufe - 1];

test("Punkte je Ernte = Wurzel der Feldstunden mal Seltenheits-Faktor", () => {
    const loewenzahn = p("loewenzahn"); // COMMON, 4–12 s
    assert.ok(Math.abs(m.meisterPunkteJeErnte(loewenzahn) - Math.sqrt(8 / 3600)) < 1e-12);
    const erbsen = p("erbsen"); // COMMON, Staude: Zyklus 45 s, 1 Frucht
    assert.ok(Math.abs(m.meisterPunkteJeErnte(erbsen) - Math.sqrt(45 / 3600)) < 1e-12);
    for (const s of SEED_CATALOGUE) {
        assert.ok(m.meisterPunkteJeErnte(s) > 0, `${s.id} bringt keine Punkte`);
        assert.ok(m.MEISTER_SELTENHEIT[s.rarity], `${s.id}: Seltenheit ${s.rarity} ohne Faktor`);
    }
});

test("Legendary braucht bei gleicher Reifezeit weniger Ernten als Rare", () => {
    // Banane (LEGENDARY) und Blaubeere (RARE) belegen ein Feld gleich lange je Frucht
    assert.equal(m.meisterFeldstunden(p("banane")), m.meisterFeldstunden(p("blaubeere")));
    for (let stufe = 1; stufe <= 5; stufe++) {
        assert.ok(ab("banane", stufe) < ab("blaubeere", stufe), `Stufe ${stufe}`);
    }
});

test("Schwellen je Sorte: glatt gerundet, steigend, mindestens eine Ernte", () => {
    assert.equal(m.meisterRund(7130), 7100);
    assert.equal(m.meisterRund(1061), 1100);
    assert.equal(m.meisterRund(38377), 38000);
    assert.equal(m.meisterRund(71.4), 71);
    assert.equal(m.meisterRund(0.2), 1);
    for (const s of SEED_CATALOGUE) {
        const { stufen, sternJe } = m.meisterSchwellen(s);
        assert.equal(stufen.length, 5);
        assert.ok(stufen[0] >= 1, s.id);
        for (let i = 1; i < 5; i++) assert.ok(stufen[i] > stufen[i - 1], `${s.id}: Stufe ${i + 1} nicht über Stufe ${i}`);
        assert.ok(sternJe >= 1 && Number.isInteger(sternJe), s.id);
        // höchstens zwei Stellen ungleich null
        for (const n of [...stufen, sternJe]) assert.ok(n < 100 || String(n).replace(/0+$/, "").length <= 2, `${s.id}: ${n} nicht glatt`);
    }
});

test("Stufen an den Schwellen, Sterne ab Diamant, Rang zählt beides", () => {
    const id = "passionsfrucht";
    assert.equal(m.meisterStand(p(id), 0).stufe, 0);
    assert.equal(m.meisterStand(p(id), ab(id, 1) - 1).stufe, 0);
    assert.equal(m.meisterStand(p(id), ab(id, 1)).stufeName, "Bronze");
    assert.equal(m.meisterStand(p(id), ab(id, 2)).stufeName, "Silber");
    assert.equal(m.meisterStand(p(id), ab(id, 3)).stufeName, "Gold");
    assert.equal(m.meisterStand(p(id), ab(id, 4)).stufeName, "Platin");
    const diamant = m.meisterStand(p(id), ab(id, 5));
    assert.equal(diamant.stufeName, "Diamant");
    assert.equal(diamant.sterne, 0);
    assert.equal(diamant.rang, 5);
    const sternJe = m.meisterSchwellen(p(id)).sternJe;
    const zweiSterne = m.meisterStand(p(id), ab(id, 5) + 2 * sternJe);
    assert.equal(zweiSterne.stufe, 5);
    assert.equal(zweiSterne.sterne, 2);
    assert.equal(zweiSterne.rang, 7);
    assert.equal(zweiSterne.naechsteName, "Stern 3");
});

test("Ernten bis zur nächsten Stufe stimmen auf die Ernte genau", () => {
    for (const id of ["loewenzahn", "gurke", "orange", "sternfrucht", "mondblume"]) {
        const { stufen } = m.meisterSchwellen(p(id));
        for (const anzahl of [0, 1, 7, 250, 4000, stufen[2], stufen[4] + 3]) {
            const stand = m.meisterStand(p(id), anzahl);
            const danach = m.meisterStand(p(id), anzahl + stand.erntenBis);
            const kurzDavor = m.meisterStand(p(id), anzahl + stand.erntenBis - 1);
            assert.ok(danach.rang > stand.rang, `${id} ${anzahl}: nach ${stand.erntenBis} Ernten kein Aufstieg`);
            assert.equal(kurzDavor.rang, stand.rang, `${id} ${anzahl}: Aufstieg schon eine Ernte früher`);
            assert.ok(stand.anteil >= 0 && stand.anteil < 1);
        }
    }
});

test("Ältere Ernten zählen nicht: nur der eigene Zähler `meister`", () => {
    const jetzt = 1e12;
    const staude = (seedId, rarity) => ({
        seedId, name: seedId, rarity, singleUse: false, stage: "fruiting", instanceId: `t-${seedId}`,
        fruitCycleMs: 60000, maxFruits: 1,
        fruitSlots: [{ readyAt: jetzt - 1000, norm: 0.5, specialType: null, statusEffects: [] }],
    });
    const state = {
        gold: 0, xp: 0, skills: {}, harvestedItems: [], inventory: [], inventoryMaxSlots: 50,
        logbuch: { orange: { min: 3, max: 40, effekte: [], anzahl: 1_000_000 } },
        plotPlants: { "1_1": staude("orange", "EPIC"), "2_1": staude("gurke", "UNCOMMON") },
    };
    assert.equal(m.standVon(state, "orange").stufe, 0);
    assert.equal(m.rangVon(state), 0);
    // Die nächste Ernte startet den Zähler bei 1, `anzahl` läuft weiter
    assert.equal(harvestCell(state, "1_1", jetzt).ok, true);
    assert.equal(state.logbuch.orange.meister, 1);
    assert.equal(state.logbuch.orange.anzahl, 1_000_001);
    // Eine ganz neue Sorte bekommt beide Zähler ab 1
    assert.equal(harvestCell(state, "2_1", jetzt).ok, true);
    assert.equal(state.logbuch.gurke.meister, 1);
    assert.equal(state.logbuch.gurke.anzahl, 1);
});

test("Vorteile hängen an der Stufe der Sorte", () => {
    const state = { logbuch: { orange: { meister: ab("orange", 2) }, gurke: { meister: 3 } } };
    assert.equal(m.normExp(state, "orange"), 1.25);   // Silber
    assert.equal(m.normExp(state, "gurke"), 1.35);    // nichts
    assert.equal(m.wuchs(state, "orange"), 0);
    state.logbuch.orange.meister = ab("orange", 3);
    assert.equal(m.wuchs(state, "orange"), 0.05);     // Gold
    assert.equal(m.veredeln(state, "orange"), 0);
    state.logbuch.orange.meister = ab("orange", 4);
    assert.equal(m.veredeln(state, "orange"), 0.03);  // Platin
});

test("Größenwurf: kleinerer Exponent gibt im Mittel größere Früchte", () => {
    let a = 0; let b = 0; const n = 20000;
    let s = 12345;
    const zufall = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) { const u = zufall; a += m.wuerfleNorm(1.35, u); b += m.wuerfleNorm(1.25, u); }
    assert.ok(Math.abs(a / n - 1 / 2.35) < 0.01);
    assert.ok(Math.abs(b / n - 1 / 2.25) < 0.01);
    // Ohne gültiges Feld gilt der alte Exponent
    assert.equal(m.wuerfleNorm(undefined, () => 0.5), Math.pow(0.5, 1.35));
    assert.equal(m.wuerfleNorm(-2, () => 0.5), Math.pow(0.5, 1.35));
});

test("Rang und Aufstiege aus dem Logbuch; Ernte meldet den Aufstieg", () => {
    const state = {
        logbuch: { orange: { meister: ab("orange", 1) - 1 }, birne: { meister: ab("birne", 2) } },
    };
    assert.equal(m.rangVon(state), 2); // Birne Silber, Orange noch nichts
    const vorher = m.rangKopie(state);
    state.logbuch.orange.meister += 1;
    assert.deepEqual(m.aufstiegeSeit(vorher, state).map((x) => [x.seedId, x.stufeName]), [["orange", "Bronze"]]);
    assert.equal(m.aufstiegeSeit(m.rangKopie(state), state).length, 0);
});

test("echte Ernte zählt über das Logbuch und neue Fruchtstände tragen den Exponenten", () => {
    const jetzt = 1e12;
    const state = {
        gold: 0, xp: 0, skills: {}, harvestedItems: [], inventory: [], inventoryMaxSlots: 50,
        logbuch: { orange: { min: 10, max: 10, effekte: [], anzahl: 5000, meister: ab("orange", 2) } },
        plotPlants: {
            "1_1": {
                seedId: "orange", name: "Orange", rarity: "EPIC", singleUse: false, stage: "fruiting",
                instanceId: "t1", normExp: 1.25, fruitCycleMs: 60000, maxFruits: 1,
                fruitSlots: [{ readyAt: jetzt - 1000, norm: 0.5, specialType: null, statusEffects: [] }],
            },
        },
    };
    const vorher = state.logbuch.orange.meister;
    const r = harvestCell(state, "1_1", jetzt);
    assert.equal(r.ok, true);
    assert.ok(state.logbuch.orange.meister > vorher);
    assert.equal(state.logbuch.orange.meister - vorher, state.logbuch.orange.anzahl - 5000);
    assert.equal(m.standVon(state, "orange").stufeName, "Silber");
    assert.ok(Number.isFinite(state.plotPlants["1_1"].fruitSlots[0].norm));
});

test("Rangliste „meister“ sortiert nach Rang", () => {
    const farms = new Map([
        ["a", { twitchLogin: "anna", logbuch: { birne: { anzahl: 9e6, meister: ab("birne", 3) } } }],   // Gold = 3
        ["b", { twitchLogin: "ben", logbuch: { birne: { meister: ab("birne", 1) } } }],                   // Bronze = 1
        ["c", { twitchLogin: "cem", logbuch: { birne: { anzahl: 9e6 } } }],                               // alte Ernten zählen nicht
    ]);
    const { meister } = ranglisten(farms);
    assert.deepEqual(meister.map((x) => [x.name, x.rang]), [["anna", 3], ["ben", 1]]);
});
