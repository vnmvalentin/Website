// Tests für die Gönner-Bestellungen (world/goenner.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const goenner = require("./goenner");
const ereignisse = require("./ereignisse");
const { wocheVon } = require("./wettbewerb");

const T = Date.UTC(2026, 11, 2, 12); // Mittwoch der Woche ab 30.11.2026
const MIN = 60000;
const MRD = 1_000_000_000;
const spieler = (login, gold) => ({ twitchLogin: login, gold, goldGesamt: gold });

function server(...staende) {
    return new Map(staende.map((s, i) => [String(i + 1), s]));
}

test.beforeEach(() => ereignisse.beendeAlles());

test("Preis: Grundpreis je Wetter im Verhältnis seines Zusatzerlöses, jede Bestellung der Woche verdoppelt alle", () => {
    assert.deepEqual(goenner.preiseFuer(0), { rain: MRD / 4, snow: MRD / 2, thunder: MRD, moonlight: 2 * MRD });
    assert.equal(goenner.preisFuer(1, "moonlight"), 4 * MRD);
    assert.equal(goenner.preisFuer(5, "thunder"), 32 * MRD);
    assert.equal(goenner.preisFuer(3, "rain"), 2 * MRD);
    assert.equal(goenner.preisFuer(0, "sun"), null, "Sonne kann man nicht bestellen");

    // Je Gold bringt jedes Wetter beim Verkauf gleich viel Zusatzerlös (core/weather.js)
    const { WEATHER_SELL_BOOST } = require("../core/weather");
    const EFFEKT = { rain: "wet", snow: "frozen", thunder: "charged", moonlight: "moonlit" };
    const jeMrd = goenner.GOENNER_WETTER.map((t) => (WEATHER_SELL_BOOST[EFFEKT[t]] - 1) / (goenner.preisFuer(0, t) / MRD));
    for (const w of jeMrd) assert.ok(Math.abs(w - jeMrd[0]) < 1e-9, `gleich viel je Gold: ${jeMrd.join(" / ")}`);
});

test("Bestellen zieht Gold ab, setzt das Wetter für alle mit Namen und zählt für den ganzen Server", () => {
    const a = spieler("anna", 10 * MRD);
    const b = spieler("bert", 10 * MRD);
    const farms = server(a, b);

    const r = goenner.bestellen(farms, a, "rain", T);
    assert.equal(r.ok, true);
    assert.equal(r.preis, MRD / 4);
    assert.equal(a.gold, 10 * MRD - MRD / 4);
    assert.deepEqual(r.welt, { wetterTyp: "rain", wetterBis: T + 15 * MIN, wetterVon: "anna", partyBis: null });
    assert.equal(a.goenner.anzahl, 1);
    assert.equal(a.goenner.ausgegeben, MRD / 4);
    assert.equal(a.goenner.bestellungen[0].preis, MRD / 4);

    // Ein anderer Spieler zahlt danach für JEDES Wetter das Doppelte, auch für ein anderes.
    const s = goenner.stand(farms, b, T + 16 * MIN);
    assert.equal(s.anzahlWoche, 1);
    assert.deepEqual(s.preise, { rain: MRD / 2, snow: MRD, thunder: 2 * MRD, moonlight: 4 * MRD });
    assert.equal(s.laeuft, null);
    assert.deepEqual(s.zuletzt.map((z) => z.von), ["anna"]);
    const r2 = goenner.bestellen(farms, b, "moonlight", T + 16 * MIN);
    assert.equal(r2.ok, true);
    assert.equal(r2.preis, 4 * MRD);
    assert.equal(b.gold, 6 * MRD);
    assert.equal(goenner.stand(farms, a, T + 40 * MIN).preise.thunder, 4 * MRD);
});

test("Solange Sonderwetter läuft, nimmt der Server keine neue Bestellung an", () => {
    const a = spieler("anna", 10 * MRD);
    const b = spieler("bert", 10 * MRD);
    const farms = server(a, b);
    goenner.bestellen(farms, a, "thunder", T);
    const r = goenner.bestellen(farms, b, "rain", T + 5 * MIN);
    assert.equal(r.ok, false);
    assert.equal(r.status, 409);
    assert.match(r.error, /noch 10 Min/);
    assert.equal(b.gold, 10 * MRD, "nichts abgezogen");

    // Auch Admin-Wetter sperrt.
    ereignisse.beendeAlles();
    ereignisse.setzeWetter("snow", 15, T + 20 * MIN);
    assert.equal(goenner.bestellen(farms, b, "rain", T + 21 * MIN).ok, false);
});

test("Zu wenig Gold oder unbekanntes Wetter: nichts passiert", () => {
    // 1 Mrd reicht für Donner, aber nicht für Mondschein (2 Mrd)
    const a = spieler("anna", MRD);
    const farms = server(a);
    const r = goenner.bestellen(farms, a, "moonlight", T);
    assert.equal(r.ok, false);
    assert.match(r.error, /reicht dein Gold nicht/);
    assert.equal(goenner.bestellen(farms, spieler("x", 5 * MRD), "sun", T).ok, false);
    assert.equal(a.gold, MRD);
    assert.equal(ereignisse.stand(T).wetterTyp, null);
});

test("Montag fangen die Preise wieder beim Grundpreis an", () => {
    const a = spieler("anna", 100 * MRD);
    const farms = server(a);
    goenner.bestellen(farms, a, "rain", T);
    ereignisse.beendeAlles();
    assert.equal(goenner.bestellen(farms, a, "snow", T + 20 * MIN).preis, MRD);
    assert.equal(goenner.stand(farms, a, T + 40 * MIN).preise.moonlight, 8 * MRD);
    const naechsteWoche = wocheVon(T).ende + MIN;
    assert.deepEqual(goenner.stand(farms, a, naechsteWoche).preise, goenner.preiseFuer(0));
    assert.equal(goenner.stand(farms, a, naechsteWoche).meine.anzahl, 2, "die eigene Gesamtzahl bleibt");
});

test("Nach einem Neustart läuft die bezahlte Bestellung weiter", () => {
    const a = spieler("anna", 10 * MRD);
    const farms = server(a);
    goenner.bestellen(farms, a, "moonlight", T);
    ereignisse.beendeAlles(); // wie ein Neustart: der Arbeitsspeicher ist leer

    // Vor dem Wiederherstellen darf trotzdem niemand dazwischen bestellen.
    assert.equal(goenner.bestellen(farms, spieler("bert", 10 * MRD), "rain", T + 3 * MIN).ok, false);

    const welt = goenner.wiederherstellen(farms, T + 5 * MIN);
    assert.equal(welt.wetterTyp, "moonlight");
    assert.equal(welt.wetterVon, "anna");
    assert.equal(welt.wetterBis, T + 15 * MIN);
    // Abgelaufene Bestellung kommt nicht zurück.
    ereignisse.beendeAlles();
    assert.equal(goenner.wiederherstellen(farms, T + 16 * MIN), null);
});

test("Chat-Ansage nennt den Besteller und das Wetter", () => {
    assert.equal(goenner.chatText("anna", "thunder"), "anna hat 15 Minuten Donner für alle bestellt.");
});
