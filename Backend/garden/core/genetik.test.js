// Tests für die Genetik je Sorte (core/genetik.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const g = require("./genetik");
const m = require("./meisterschaft");
const { SEED_CATALOGUE } = require("./catalogue");
const { wachstumsAbzugFuer, harvestCell } = require("./economy");

const KAT = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
const p = (id) => KAT.get(id);
/** Meister-Ernten, ab denen Stufe `stufe` (1–5) gilt. */
const ab = (id, stufe) => m.meisterSchwellen(p(id)).stufen[stufe - 1];


test("Preise steigen glatt gerundet; alle vier Anlagen ganz oben kosten etwa bis Diamant", () => {
    assert.equal(g.genetikPreis(1), 100);
    assert.equal(g.genetikPreis(0), Infinity);
    assert.equal(g.genetikPreis(21), Infinity);
    let summe = 0;
    for (let s = 1; s <= g.GENETIK_MAX; s++) {
        const preis = g.genetikPreis(s);
        if (s > 1) assert.ok(preis > g.genetikPreis(s - 1), `Stufe ${s}`);
        assert.ok(preis < 100 || String(preis).replace(/0+$/, "").length <= 2, `${preis} nicht glatt`);
        summe += preis;
    }
    const diamant = m.MEISTER_STUFEN[4].ab;
    assert.ok(summe * 4 > diamant * 0.9 && summe * 4 < diamant * 1.5, `alle vier: ${summe * 4}, Diamant ${diamant}`);
});

test("Medaille deckelt: Bronze 4, Silber 8 … Diamant 20, ohne Medaille nichts", () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(g.genetikDeckel), [0, 4, 8, 12, 16, 20, 20]);
});

test("Erbgut kommt aus den Meister-Ernten; alte Ernten bringen keins", () => {
    const state = { logbuch: { orange: { anzahl: 50_000 } } };
    assert.equal(g.erbgutVon(state, "orange"), 0);
    state.logbuch.orange.meister = 100;
    assert.equal(g.erbgutVon(state, "orange"), Math.floor(100 * m.meisterPunkteJeErnte(p("orange"))));
    state.genetik = { orange: { ausgegeben: 50 } };
    assert.equal(g.erbgutVon(state, "orange"), Math.floor(100 * m.meisterPunkteJeErnte(p("orange")) - 50));
});

test("Verbessern prüft Sorte, Anlage, Medaille und Erbgut", () => {
    assert.equal(g.verbessern({}, "gibtsnicht", "wuchs").ok, false);
    assert.equal(g.verbessern({ logbuch: { orange: { meister: 1e6 } } }, "orange", "flügel").ok, false);

    // Viel Erbgut, aber keine Medaille: noch gesperrt
    const ohne = { logbuch: { orange: { meister: ab("orange", 1) - 1 } } };
    const r0 = g.verbessern(ohne, "orange", "wuchs");
    assert.equal(r0.ok, false);
    assert.match(r0.error, /Bronze/);

    // Bronze mit genau dem Erbgut für Stufe 1
    const state = { logbuch: { orange: { meister: ab("orange", 1) } } };
    const vorher = g.erbgutVon(state, "orange");
    const r1 = g.verbessern(state, "orange", "wuchs");
    assert.equal(r1.ok, true);
    assert.equal(state.genetik.orange.wuchs, 1);
    assert.equal(state.genetik.orange.ausgegeben, 100);
    assert.equal(g.erbgutVon(state, "orange"), vorher - 100);

    // Zu wenig Erbgut für die nächste Stufe
    state.logbuch.orange.meister = ab("orange", 1);
    state.genetik.orange.ausgegeben = Math.floor(ab("orange", 1) * m.meisterPunkteJeErnte(p("orange")));
    const r2 = g.verbessern(state, "orange", "wuchs");
    assert.equal(r2.ok, false);
    assert.match(r2.error, /Erbgut/);

    // Bronze deckelt bei 4, auch mit reichlich Erbgut
    const reich = {
        logbuch: { orange: { meister: ab("orange", 2) - 1 } }, // Bronze, kurz vor Silber
        genetik: { orange: { ertrag: 4, ausgegeben: 0 } },
    };
    assert.equal(m.standVon(reich, "orange").stufe, 1);
    assert.ok(g.erbgutVon(reich, "orange") >= g.genetikPreis(5));
    const r3 = g.verbessern(reich, "orange", "ertrag");
    assert.equal(r3.ok, false);
    assert.match(r3.error, /nächste Medaille/);
    reich.logbuch.orange.meister = ab("orange", 2); // Silber: jetzt bis 8
    assert.equal(g.verbessern(reich, "orange", "ertrag").ok, true);
    assert.equal(reich.genetik.orange.ertrag, 5);

    // Ganz oben
    const voll = { logbuch: { orange: { meister: 1e9 } }, genetik: { orange: { wetter: 20 } } };
    assert.match(g.verbessern(voll, "orange", "wetter").error, /ganz oben/);
});

test("Wirkungen: Wuchs im Wachstumsabzug, Größe im Exponenten, Ertrag und Wetter als Zahl", () => {
    const state = { logbuch: { orange: { meister: ab("orange", 1) } }, genetik: { orange: { wuchs: 7, groesse: 4, ertrag: 3, wetter: 10 } } };
    const ohne = { logbuch: { orange: { meister: ab("orange", 1) } } };
    assert.ok(Math.abs(wachstumsAbzugFuer(state, "orange") - wachstumsAbzugFuer(ohne, "orange") - 0.07) < 1e-12);
    assert.ok(Math.abs(g.normExp(state, "orange") - (1.35 - 0.04)) < 1e-12);
    assert.ok(Math.abs(g.ertrag(state, "orange") - 0.03) < 1e-12);
    assert.equal(g.genetikWetter(state.genetik.orange), 1.5);
    // Andere Sorten bleiben unberührt
    assert.equal(wachstumsAbzugFuer(state, "tomate"), wachstumsAbzugFuer(ohne, "tomate"));
    // Silber und Größe stapeln sich, der Exponent fällt nie unter 1
    assert.ok(Math.abs(g.genetikNormExp(2, { groesse: 20 }) - 1.05) < 1e-12);
    assert.equal(g.genetikNormExp(5, { groesse: 99 }), 1.05);
});

test("Größe 20 bringt spürbar, aber nicht übermäßig mehr Riesen", () => {
    const ohneMedaille = g.genetikRiesenPlus(0, { groesse: 20 });
    const mitSilber = g.genetikRiesenPlus(2, { groesse: 20 });
    assert.ok(ohneMedaille > 0.12 && ohneMedaille < 0.25, String(ohneMedaille));
    assert.ok(mitSilber > 0.12 && mitSilber < 0.25, String(mitSilber));
    assert.equal(g.genetikRiesenPlus(3, {}), 0);
});

test("Neue Fruchtstände nach der Ernte tragen den Exponenten aus Medaille und Anlage", () => {
    const jetzt = 1e12;
    const state = {
        gold: 0, xp: 0, skills: {}, harvestedItems: [], inventory: [], inventoryMaxSlots: 50,
        logbuch: { orange: { min: 10, max: 10, effekte: [], anzahl: 10, meister: ab("orange", 2) } },
        genetik: { orange: { groesse: 6 } },
        plotPlants: {
            "1_1": {
                seedId: "orange", name: "Orange", rarity: "EPIC", singleUse: false, stage: "fruiting",
                instanceId: "t1", normExp: 1.25, fruitCycleMs: 60000, maxFruits: 1,
                fruitSlots: [{ readyAt: jetzt - 1000, norm: 0.5, specialType: null, statusEffects: [] }],
            },
        },
    };
    assert.equal(harvestCell(state, "1_1", jetzt).ok, true);
    assert.ok(Math.abs(g.normExp(state, "orange") - (1.25 - 0.06)) < 1e-12);
});

test("Pflanzen merken sich Wuchs und Größe vom Setzen, für die Infokarte", () => {
    assert.equal(g.beimPflanzen({}, "orange"), null);
    assert.equal(g.beimPflanzen({ genetik: { orange: { ertrag: 3, wetter: 2 } } }, "orange"), null);
    assert.deepEqual(g.beimPflanzen({ genetik: { orange: { wuchs: 3, ertrag: 1 } } }, "orange"), { wuchs: 3, groesse: 0 });
    assert.deepEqual(g.beimPflanzen({ genetik: { orange: { wuchs: 99, groesse: 2 } } }, "orange"), { wuchs: 20, groesse: 2 });
});

test("Stauden: Gold-Medaille und Wuchs verkürzen jede nachwachsende Frucht, sofort", () => {
    const { fruchtZyklusFuer, fruchtAbzugFuer } = require("./economy");
    const orange = p("orange");
    const basis = orange.fruitCycleSec * 1000;
    const jetzt = 1e12;
    const state = {
        gold: 0, xp: 0, skills: {}, harvestedItems: [], inventory: [], inventoryMaxSlots: 50,
        logbuch: { orange: { min: 10, max: 10, effekte: [], anzahl: 10, meister: ab("orange", 3) } },
        genetik: { orange: { wuchs: 4 } },
        plotPlants: {
            "1_1": {
                seedId: "orange", name: "Orange", rarity: "EPIC", singleUse: false, stage: "fruiting",
                instanceId: "t2", normExp: 1.35, fruitCycleMs: basis, maxFruits: 1,
                fruitSlots: [{ readyAt: jetzt - 1000, norm: 0.5, specialType: null, statusEffects: [] }],
            },
        },
    };
    // Gold (5 %) + Wuchs 4 (4 %), ohne Grünen Daumen
    assert.ok(Math.abs(fruchtAbzugFuer(state, "orange") - 0.09) < 1e-12);
    assert.equal(fruchtZyklusFuer(state, orange), Math.round(basis * 0.91));
    assert.equal(fruchtZyklusFuer({}, orange), basis);
    // Die Staude stand schon vorher (Zyklus ohne Abzug) — die nächste Frucht kommt trotzdem schneller
    assert.equal(harvestCell(state, "1_1", jetzt).ok, true);
    const pl = state.plotPlants["1_1"];
    assert.equal(pl.fruitCycleMs, Math.round(basis * 0.91));
    const bis = pl.fruitSlots[0].readyAt - jetzt;
    assert.ok(bis >= 0.8 * pl.fruitCycleMs - 1 && bis <= 1.2 * pl.fruitCycleMs + 1, String(bis));
});
