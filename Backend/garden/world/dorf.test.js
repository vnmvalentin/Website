// Tests für den Dorf-Ausbau (world/dorf.js, core/dorfWirkung.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const dorf = require("./dorf");
const dorfWirkung = require("../core/dorfWirkung");

const MRD = 1_000_000_000;
const T = Date.UTC(2026, 11, 2, 12);

function spieler(login, gold, fruechte = []) {
    return { twitchLogin: login, gold, goldGesamt: gold, harvestedItems: fruechte };
}
const KATALOG = new Map(require("../core/catalogue").SEED_CATALOGUE.map((s) => [s.id, s]));
/** Eine geerntete Frucht wie aus harvestCell: Stauden-Früchte tragen singleUse: false. */
function frucht(seedId, size = 10, extra = {}) {
    return { seedId, size, singleUse: KATALOG.get(seedId)?.singleUse !== false, ...extra };
}

test.beforeEach(() => dorf._zuruecksetzen());
test.after(() => dorf._zuruecksetzen());

test("Ziele: Gold +30 % je Stufe, Früchte wachsen langsamer, nie zweimal dieselbe Sorte", () => {
    for (const g of dorf.GEBAEUDE) {
        let vorher = null;
        for (let n = 1; n <= 25; n++) {
            const z = dorf.zielFuer(g.id, n);
            assert.equal(z.gold, Math.round(40 * MRD * 1.3 ** (n - 1)));
            assert.ok(Number.isInteger(z.gold), `${g.id} ${n}: ganzes Gold`);
            assert.ok(z.ernte >= 10, `${g.id} ${n}: mindestens 10 Früchte`);
            assert.ok(z.ernte <= 300 * 2 * 1.25 ** (n - 1) * 1.05, `${g.id} ${n}: höchstens zwei Stunden à 300 je Stufe`);
            assert.notEqual(z.sorte, vorher, `${g.id} ${n}: dieselbe Sorte wie davor`);
            vorher = z.sorte;
        }
    }
    // Ohne Kreuzungen und Mythic; die ersten Stufen nur Common/Uncommon
    const { SEED_CATALOGUE } = require("../core/catalogue");
    const katalog = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
    for (const g of dorf.GEBAEUDE) {
        for (let n = 1; n <= 3; n++) {
            const s = katalog.get(dorf.zielFuer(g.id, n).sorte);
            assert.ok(["COMMON", "UNCOMMON"].includes(s.rarity));
            assert.ok(!s.kreuzung);
        }
    }
});

test("Spenden: Gold nur bis zum Ziel und nur, was man hat; Früchte die billigsten zuerst", () => {
    const ziel = dorf.zielFuer("muehle", 1);
    const teuer = frucht(ziel.sorte, 50, { specialData: { name: "Golden" } });
    const billig = frucht(ziel.sorte, 1);
    const fremd = frucht(ziel.sorte === "salat" ? "spinat" : "salat", 1);
    const a = spieler("anna", 1.5 * MRD, [teuer, billig, fremd]);

    const r = dorf.spenden(a, "1", "muehle", { gold: 5 * MRD, anzahl: 1 }, T);
    assert.equal(r.ok, true);
    assert.equal(r.gespendet.gold, 1.5 * MRD, "nur was da ist");
    assert.equal(a.gold, 0);
    assert.equal(r.gespendet.anzahl, 1);
    assert.deepEqual(a.harvestedItems, [teuer, fremd], "die billige Frucht ist weg, die goldene bleibt");
    assert.equal(r.dorf.gold, 1.5 * MRD);
    assert.equal(r.dorf.ernte, 1);
    assert.equal(r.dorf.topGesamt[0].name, "anna");
    assert.equal(r.fertig, null);

    const b = spieler("bert", ziel.gold + 10 * MRD);
    const r2 = dorf.spenden(b, "2", "muehle", { gold: ziel.gold + 10 * MRD }, T);
    assert.equal(r2.gespendet.gold, ziel.gold - 1.5 * MRD, "nur der Rest bis zum Ziel");
    assert.equal(b.gold, 11.5 * MRD);
});

test("Kurve: der Reichste beim Umbau (23 T) bezahlt kein Gebäude allein bis Stufe 20", () => {
    let summe = 0;
    for (let n = 1; n <= 20; n++) summe += dorf.zielFuer("muehle", n).gold;
    assert.ok(summe > 23_000 * MRD, `Stufe 1–20 kostet ${summe / 1e12} T`);
    assert.ok(summe * 4 < 150_000 * MRD, "alle vier bis Stufe 20 bleiben erreichbar (unter 150 T)");
    // Stufe 1 ist auch für kleinere Höfe in Teilen machbar, aber kein Taschengeld
    assert.ok(dorf.zielFuer("muehle", 1).gold >= 10 * MRD);
});

test("Spenden ohne passende Frucht oder ohne Gold wird abgelehnt", () => {
    const a = spieler("anna", 0, [frucht("gibtsnicht")]);
    assert.equal(dorf.spenden(a, "1", "muehle", { anzahl: 5 }).ok, false);
    assert.equal(dorf.spenden(a, "1", "muehle", { gold: 100 }).ok, false);
    assert.equal(dorf.spenden(a, "1", "rathaus", { gold: 100 }).ok, false);
});

test("Stufe fertig: Stufe steigt, Fortschritt leert sich, Wirkung gilt sofort, Dank an die Spender", () => {
    const ziel = dorf.zielFuer("muehle", 1);
    const a = spieler("anna", 100 * MRD, Array.from({ length: ziel.ernte }, () => frucht(ziel.sorte)));
    const r = dorf.spenden(a, "1", "muehle", { gold: ziel.gold, anzahl: ziel.ernte }, T);
    assert.equal(r.ok, true);
    assert.deepEqual(r.fertig, { gebaeude: "muehle", name: "Mühle", stufe: 1, spender: ["anna"], freischaltung: null });
    assert.equal(r.dorf.stufe, 1);
    assert.equal(r.dorf.gold, 0);
    assert.equal(r.dorf.ernte, 0);
    assert.deepEqual(r.dorf.topStufe, []);
    assert.equal(r.dorf.topGesamt[0].name, "anna");
    assert.equal(dorfWirkung.wirkung().verkauf, 1.01);
    assert.equal(r.dorfStand.gebaeude.muehle.stufe, 1);
    assert.match(dorf.chatText(r.fertig), /^Mühle ist jetzt Stufe 1! Am meisten gegeben: anna\.$/);
});

test("Freischaltung bei Stufe 5 steht in der Ansage", () => {
    dorf._zuruecksetzen({ gebaeude: { leuchtturm: { stufe: 4 } } });
    const ziel = dorf.zielFuer("leuchtturm", 5);
    const a = spieler("anna", ziel.gold, Array.from({ length: ziel.ernte }, () => frucht(ziel.sorte)));
    const r = dorf.spenden(a, "1", "leuchtturm", { gold: ziel.gold, anzahl: ziel.ernte }, T);
    assert.equal(r.fertig.stufe, 5);
    assert.match(r.fertig.freischaltung, /Mondschein/);
    assert.match(dorf.chatText(r.fertig), /Neu für alle: Mondschein kommt öfter/);
    assert.equal(dorfWirkung.wirkung().mondschein, 0.025);
    assert.equal(r.dorf.freischaltungen[0].aktiv, true);
    assert.equal(r.dorf.freischaltungen[1].aktiv, false);
});

test("Speicher: lädt den Stand, nimmt vor dem Laden nichts an, speichert nach jeder Spende", () => {
    let offen = false;
    let gespeichert = null;
    dorf.init({
        laden: () => (offen ? { gebaeude: { markthalle: { stufe: 7, gold: 5, ernte: 1 } } } : undefined),
        speichern: (k, v) => { gespeichert = { k, v: JSON.parse(JSON.stringify(v)) }; },
    });
    const a = spieler("anna", 10 * MRD);
    const zu = dorf.spenden(a, "1", "markthalle", { gold: MRD });
    assert.equal(zu.ok, false);
    assert.equal(zu.status, 503);
    assert.equal(a.gold, 10 * MRD);
    assert.equal(dorf.kurzStand(), null);

    offen = true;
    assert.equal(dorf.kurzStand().gebaeude.markthalle.stufe, 7);
    assert.equal(dorfWirkung.stufenJetzt().markthalle, 7);
    const r = dorf.spenden(a, "1", "markthalle", { gold: MRD });
    assert.equal(r.ok, true);
    assert.equal(gespeichert.k, "dorf");
    assert.equal(gespeichert.v.gebaeude.markthalle.gold, 5 + MRD);
    dorf.init({});
});

test("Wirkungen kommen an: Verkauf, Wachstum, Nachfrage, Laden, Wetter, Angeln", () => {
    const economy = require("../core/economy");
    const nachfrage = require("../core/nachfrage");
    const laden = require("../core/laden");
    const { wetterAusRotation } = require("../core/wetterVerlauf");

    const ohne = { verkauf: economy.haendlerMultiplikator({}), wuchs: economy.wachstumsAbzugFuer({}, "tomate"),
        frucht: economy.fruchtAbzugFuer({}, "orange"), nachfrage: nachfrage.stand(T).sorten.length };
    dorf._zuruecksetzen({ gebaeude: { muehle: { stufe: 10 }, gewaechshaus: { stufe: 15 }, markthalle: { stufe: 20 }, leuchtturm: { stufe: 20 } } });

    // Mitbauer bekommen die persönlichen Vorteile voll, alle anderen ({}) zur Hälfte
    const mitbauer = { dorfGegeben: { muehle: MRD, gewaechshaus: MRD, leuchtturm: MRD } };
    assert.ok(Math.abs(economy.haendlerMultiplikator(mitbauer) / ohne.verkauf - 1.1) < 1e-9, "Mühle 10: +10 %");
    assert.ok(Math.abs(economy.wachstumsAbzugFuer(mitbauer, "tomate") - ohne.wuchs - 0.15) < 1e-9, "Gewächshaus 15: −15 %");
    assert.ok(Math.abs(economy.fruchtAbzugFuer(mitbauer, "orange") - ohne.frucht - 0.15) < 1e-9);
    assert.ok(Math.abs(economy.haendlerMultiplikator({}) / ohne.verkauf - 1.05) < 1e-9, "ohne Mitbau: +5 %");
    assert.ok(Math.abs(economy.wachstumsAbzugFuer({}, "tomate") - ohne.wuchs - 0.075) < 1e-9, "ohne Mitbau: −7,5 %");
    const mit = nachfrage.stand(T).sorten;
    assert.equal(mit.length, ohne.nachfrage + 2, "Mühle 10: zwei gefragte Sorten mehr");

    // Markthalle 20: drei Rare, zwei Epic, jede zweite Runde Legendary
    const { SEED_CATALOGUE } = require("../core/catalogue");
    const pool = SEED_CATALOGUE.filter((s) => !s.kreuzung).map((s) => ({ seedId: s.id, rarity: s.rarity, shopChance: 0 }));
    const zustand = { pity: new Map(), ohneLegendary: 1 };
    const aktiv = laden.waehleSortiment(pool, zustand, () => 0.99, T);
    const zaehle = (r) => pool.filter((s) => s.rarity === r && aktiv.has(s.seedId)).length;
    assert.equal(zaehle("RARE"), 3);
    assert.equal(zaehle("EPIC"), 2);
    assert.equal(zaehle("LEGENDARY"), 1, "nach einer Runde ohne kommt Legendary");

    // Leuchtturm 20: Mondschein 17,5 % statt 7,5 %, nur von der Sonne genommen
    const zaehleWetter = (zuschlag) => {
        const n = {};
        for (let i = 0; i < 20000; i++) { const t = wetterAusRotation(i, zuschlag); n[t] = (n[t] || 0) + 1; }
        return n;
    };
    const vorher = zaehleWetter(0);
    const nachher = zaehleWetter(dorfWirkung.wirkung().mondschein);
    assert.ok(Math.abs(nachher.moonlight / 20000 - 0.175) < 0.01);
    assert.ok(Math.abs(vorher.moonlight / 20000 - 0.075) < 0.01);
    assert.ok(Math.abs((nachher.rain - vorher.rain) / 20000) < 0.01, "Regen bleibt gleich häufig");
    assert.ok(nachher.sun < vorher.sun);

    const glueck = dorfWirkung.fischGlueck(dorfWirkung.wirkung().fischGlueckNachts);
    assert.equal(glueck.COMMON, 1);
    assert.ok(glueck.LEGENDARY > glueck.RARE && glueck.RARE > 1);
    assert.ok(glueck.kram < 1);
});

test("Gewächshaus: Saisonsorten anderer Jahreszeiten zählen im Laden mit", () => {
    const laden = require("../core/laden");
    const { saisonStand } = require("../core/tageszeit");
    const WOCHE = 7 * 24 * 60 * 60 * 1000;
    const letzte = saisonStand(T - WOCHE).sorten[0];
    const pool = [{ seedId: letzte, rarity: "COMMON", shopChance: 0.5 }];
    // Zufall 0.7: mit Grundchance 0,5 nicht drin, mit doppelter (0,95 gedeckelt) schon.
    // Die Sorte „x" ist immer da, sonst füllte der Notnagel (leerer Laden) die erste auf.
    const ohne = laden.waehleSortiment([...pool, { seedId: "x", rarity: "COMMON", shopChance: 1 }],
        { pity: new Map(), ohneLegendary: 0 }, () => 0.7, T);
    assert.equal(ohne.has(letzte), false);
    dorf._zuruecksetzen({ gebaeude: { gewaechshaus: { stufe: 5 } } });
    const mit = laden.waehleSortiment([...pool, { seedId: "x", rarity: "COMMON", shopChance: 1 }],
        { pity: new Map(), ohneLegendary: 0 }, () => 0.7, T);
    assert.equal(mit.has(letzte), true);
});

test("Mitbauer: ab 1 Mrd gegeben voll, vorher halb; jede Spende zählt, auch Früchte; bleibt im Spielstand", () => {
    dorf._zuruecksetzen({ gebaeude: { muehle: { stufe: 14 } } });
    const neu = spieler("neu", 0.6 * MRD);
    const halb = dorfWirkung.persoenlich(neu);
    assert.ok(Math.abs(halb.verkauf - 1.07) < 1e-9, "Mühle 14 ohne Mitbau: +7 %");
    assert.equal(dorfWirkung.istMitbauer(neu, "muehle"), false);

    // Erste Spende in die laufende Stufe 15: noch nicht genug
    const r1 = dorf.spenden(neu, "9", "muehle", { gold: 0.6 * MRD }, T);
    assert.equal(r1.ok, true);
    assert.equal(neu.dorfGegeben.muehle, 0.6 * MRD);
    assert.equal(r1.dorf.mitbau.ist, false);
    assert.equal(r1.dorf.mitbau.gegeben, 0.6 * MRD);
    assert.equal(r1.dorfMitbauer.muehle, false);

    // Zweite Spende mit Früchten: deren Marktwert zählt mit
    const ziel = dorf.zielFuer("muehle", 15);
    const fruechte = Array.from({ length: 3 }, () => frucht(ziel.sorte, 99));
    neu.harvestedItems = fruechte;
    neu.gold = 0.4 * MRD;
    const r2 = dorf.spenden(neu, "9", "muehle", { gold: 0.4 * MRD, anzahl: 3 }, T);
    assert.equal(r2.ok, true);
    assert.ok(r2.gespendet.wert > 0.4 * MRD, "Früchte zählen mit ihrem Marktwert");
    assert.equal(r2.dorf.mitbau.ist, true);
    assert.equal(r2.dorfMitbauer.muehle, true);
    assert.equal(r2.dorfMitbauer.gewaechshaus, false, "gilt je Gebäude");
    assert.ok(Math.abs(dorfWirkung.persoenlich(neu).verkauf - 1.14) < 1e-9, "jetzt voll: +14 %, auch für die Stufen vor seiner Zeit");

    // Welt-Vorteile hängen nicht daran
    const welt = dorfWirkung.wirkung();
    assert.equal(dorfWirkung.persoenlich({}).nachfrageExtra, welt.nachfrageExtra);
    assert.equal(dorfWirkung.persoenlich({}).vorrat, welt.vorrat);
    assert.equal(dorfWirkung.persoenlich({}).mondschein, welt.mondschein);

    // Ansicht ohne Spielstand (fremder Blick) bleibt heil
    assert.equal(dorf.ansicht("muehle", "9").mitbau.ist, false);
    assert.equal(dorf.kurzStand().mitbau.anteilOhne, 0.5);
});
