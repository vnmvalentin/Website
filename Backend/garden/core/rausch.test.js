// Tests für den Ernte-Rausch (core/rausch.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const rausch = require("./rausch");

const MIN = 60 * 1000;

test("erste Ernte startet ohne Bonus", () => {
    const st = {};
    assert.equal(rausch.ernten(st, 1e12), 1);
    assert.equal(rausch.anzeige(st, 1e12).prozent, 0);
});

test("zehn Minuten regelmäßig ernten ergibt +15 %, mehr nicht", () => {
    const st = {};
    let t = 1e12;
    rausch.ernten(st, t);
    for (let i = 0; i < 20; i++) { t += 30 * 1000; rausch.ernten(st, t); }
    assert.equal(rausch.ernten(st, t), 1.15);
    for (let i = 0; i < 20; i++) { t += 30 * 1000; rausch.ernten(st, t); }
    assert.equal(rausch.ernten(st, t), 1.15, "Deckel bei +15 %");
});

test("Lücke über der Schonzeit baut ab, Lücke darunter nicht", () => {
    const st = {};
    let t = 1e12;
    rausch.ernten(st, t);
    for (let i = 0; i < 20; i++) { t += 30 * 1000; rausch.ernten(st, t); }
    // 59 s Pause: zählt noch als aktiv
    assert.equal(rausch.anzeige(st, t + 59 * 1000).prozent, 15);
    // 6 Minuten Pause: 5 Minuten über der Schonzeit → halber Rausch
    assert.equal(rausch.faktorAus(rausch.anzeige(st, t + 6 * MIN).aktivMs), 1.075);
    // lange weg: zurück auf null, nie darunter
    assert.equal(rausch.anzeige(st, t + 60 * MIN).prozent, 0);
});

test("mehrere Zellen im selben Moment verlängern nichts", () => {
    const st = {};
    rausch.ernten(st, 1e12);
    rausch.ernten(st, 1e12 + 30 * 1000);
    const vorher = st.ernteRausch.aktivMs;
    for (let i = 0; i < 50; i++) rausch.ernten(st, 1e12 + 30 * 1000);
    assert.equal(st.ernteRausch.aktivMs, vorher);
});

test("Rauschtrank: füllt dreimal so schnell und kostet einen Trank", () => {
    const st = { toolInventory: { rauschTraenke: 2 } };
    let t = 1e12;
    const r = rausch.trinken(st, t);
    assert.equal(r.ok, true);
    assert.equal(r.toolInventory.rauschTraenke, 1);
    assert.equal(st.toolInventory.rauschTraenke, 1);
    // 3:20 regelmäßig ernten reicht für den vollen Rausch
    for (let i = 0; i < 7; i++) { t += 30 * 1000; rausch.ernten(st, t); }
    assert.equal(rausch.anzeige(st, t).prozent, 15);
    assert.equal(rausch.anzeige(st, t).tempo, rausch.TRANK_TEMPO);
});

test("Rauschtrank: solange er wirkt, sinkt nichts — danach wieder wie gewohnt", () => {
    const st = { toolInventory: { rauschTraenke: 1 } };
    const t0 = 1e12;
    rausch.trinken(st, t0);
    rausch.ernten(st, t0 + 60 * 1000);                    // 1 min × 3 = 3 min aktive Zeit
    assert.equal(st.ernteRausch.aktivMs, 3 * MIN);
    // acht Minuten nichts getan, der Trank wirkt noch: nichts verloren, nichts gewonnen
    assert.equal(rausch.anzeige(st, t0 + 9 * MIN).aktivMs, 3 * MIN);
    assert.equal(rausch.anzeige(st, t0 + 9 * MIN).haeltBis, t0 + rausch.TRANK_DAUER_MS);
    // zwei Minuten nach dem Auslaufen: genau diese zwei Minuten fehlen
    const danach = rausch.anzeige(st, t0 + 12 * MIN);
    assert.equal(danach.aktivMs, 1 * MIN);
    assert.equal(danach.trankBis, 0);
    assert.equal(danach.tempo, 1);
});

test("Rauschtrank: läuft er mitten in einer Lücke aus, zählt nur der Teil davor dreifach", () => {
    const st = { toolInventory: { rauschTraenke: 1 } };
    const t0 = 1e12;
    rausch.trinken(st, t0);
    const kurzVorEnde = t0 + rausch.TRANK_DAUER_MS - 20 * 1000;
    rausch.schub(st, 0, kurzVorEnde);                      // nur Aktivität, kein Zuschlag
    const vorher = st.ernteRausch.aktivMs;
    rausch.ernten(st, kurzVorEnde + 50 * 1000);            // 20 s mit Trank, 30 s ohne
    assert.equal(st.ernteRausch.aktivMs, vorher + 20 * 1000 * 3 + 30 * 1000);
    assert.equal(st.ernteRausch.trankBis, undefined, "abgelaufene Wirkung wird nicht mitgeschleppt");
});

test("Rauschtrank: ohne Trank geht nichts, Nachtrinken verlängert bis zur Grenze", () => {
    assert.equal(rausch.trinken({}, 1e12).ok, false);
    const st = { toolInventory: { rauschTraenke: 5 } }; // mehr als kaufbar — hier geht es nur um die Wirkzeit
    assert.equal(rausch.trinken(st, 1e12).ok, true);
    assert.equal(rausch.trinken(st, 1e12).ok, true);
    assert.equal(rausch.trinken(st, 1e12).ok, true);
    assert.equal(st.ernteRausch.trankBis, 1e12 + 3 * rausch.TRANK_DAUER_MS);
    const zuViel = rausch.trinken(st, 1e12);
    assert.equal(zuViel.ok, false);
    assert.equal(st.toolInventory.rauschTraenke, 2, "abgelehnt kostet nichts");
});

test("Rauschtrank: Preis wächst mit dem Level (×10 je zehn Level, ab 50 fest), höchstens drei im Besitz", () => {
    const { kaufeWerkzeug, preisFuer, RAUSCHTRANK_MAX } = require("./werkzeug");
    const { xpFuerLevel } = require("./skills");
    const aufLevel = (l) => ({ xp: xpFuerLevel(l), gold: 1e12 });
    assert.equal(preisFuer(aufLevel(1), "rauschtrank"), 25_000);
    assert.equal(preisFuer(aufLevel(11), "rauschtrank"), 250_000);
    assert.equal(preisFuer(aufLevel(31), "rauschtrank"), 25_000_000);
    assert.equal(preisFuer(aufLevel(50), "rauschtrank"), 2_000_000_000);
    assert.equal(preisFuer(aufLevel(90), "rauschtrank"), 2_000_000_000, "über Level 50 kein Zuwachs mehr");
    // Der Acker spielt keine Rolle mehr
    assert.equal(preisFuer({ ...aufLevel(11), plotPlants: { "0_0": { seedId: "mondblume", singleUse: true } } }, "rauschtrank"), 250_000);
    const st = aufLevel(11);
    for (let i = 0; i < RAUSCHTRANK_MAX; i++) assert.equal(kaufeWerkzeug(st, "rauschtrank").ok, true);
    assert.equal(st.toolInventory.rauschTraenke, 3);
    assert.equal(st.gold, 1e12 - 3 * 250_000);
    assert.equal(kaufeWerkzeug(st, "rauschtrank").ok, false, "der vierte wird abgelehnt");
    assert.equal(st.gold, 1e12 - 3 * 250_000, "abgelehnt kostet nichts");
    rausch.trinken(st, 1e12);
    assert.equal(kaufeWerkzeug(st, "rauschtrank").ok, true, "nach dem Trinken ist wieder Platz");
});

test("Schub zählt als Aktivität und ist gedeckelt", () => {
    const st = {};
    rausch.ernten(st, 1e12);
    rausch.schub(st, 30 * 1000, 1e12 + 10 * 1000);
    assert.equal(st.ernteRausch.aktivMs, 40 * 1000);
    rausch.schub(st, 60 * MIN, 1e12 + 20 * 1000);
    assert.equal(st.ernteRausch.aktivMs, rausch.VOLL_MS);
});

test("gespeicherter Faktor eines Stücks ist gedeckelt", () => {
    assert.equal(rausch.vonStueck({ rausch: 9 }), 1.15);
    assert.equal(rausch.vonStueck({ rausch: 0.2 }), 1);
    assert.equal(rausch.vonStueck({}), 1);
    assert.equal(rausch.vonStueck({ rausch: "x" }), 1);
});
