// Tests für Schädlinge/Unkraut (core/stoerer.js). Ausführen: npm test -- garden
const test = require("node:test");
const assert = require("node:assert/strict");
const stoerer = require("./stoerer");
const { xpFuerLevel } = require("./skills");
const rausch = require("./rausch");

/** Würfel mit fester Folge (wiederholt den letzten Wert). */
const wuerfel = (...folge) => { let i = 0; return () => folge[Math.min(i++, folge.length - 1)]; };
const farm = (pflanzen = {}) => ({ gold: 0, goldGesamt: 0, plotPlants: pflanzen });
const karotte = { seedId: "karotte", singleUse: true };

test("ohne Glück erscheint nichts", () => {
    const st = farm({ "0_0": karotte });
    assert.equal(stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0.99)), null);
    assert.equal(stoerer.aktive(st, 1e12).length, 0);
});

test("Käfer sitzt auf einer Pflanze, Unkraut auf freiem Acker — nie auf dem Weg", () => {
    const st = farm({ "0_0": karotte });
    const k = stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0, 0, 0, 0));
    assert.equal(k.art, "kaefer");
    assert.equal(k.key, "0_0");
    for (let i = 0; i < 200; i++) {
        const s = farm({ "0_0": karotte });
        const u = stoerer.vielleichtErscheinen(s, 1e12, wuerfel(0, 0.9, Math.random(), Math.random()));
        assert.equal(u.art, "unkraut");
        const [x, y] = u.key.split("_").map(Number);
        assert.notEqual(x, 7, "nicht auf dem Holzweg");
        assert.ok(x >= 0 && x < 15 && y >= 0 && y < 7, "auf dem Grundacker");
        assert.notEqual(u.key, "0_0", "nicht auf einer Pflanze");
    }
});

test("höchstens drei gleichzeitig", () => {
    const st = farm({ "0_0": karotte, "1_0": karotte, "2_0": karotte, "3_0": karotte });
    for (let i = 0; i < 10; i++) stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0, 0, Math.random()));
    assert.equal(stoerer.aktive(st, 1e12).length, stoerer.STOERER_MAX);
});

test("fangen bringt Erfahrung statt Gold und geht nur einmal", () => {
    const st = farm({ "0_0": karotte });
    const k = stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0, 0, 0, 0));
    const r = stoerer.fangen(st, k.id, 1e12 + 1000);
    assert.equal(r.ok, true);
    assert.ok(r.fangXp >= 1);
    assert.equal(st.xp, r.fangXp);
    assert.equal(st.gold, 0, "kein Gold mehr");
    assert.equal("gold" in r, false, "kein Feld gold — es überschriebe den Kontostand in der Antwort");
    assert.equal(stoerer.fangen(st, k.id, 1e12 + 2000).ok, false, "zweimal geht nicht");
    assert.equal(st.xp, r.fangXp);
});

test("die Erfahrung wächst mit dem Level, Käfer bringen mehr als Unkraut", () => {
    const frueh = { xp: 0 };
    const spaet = { xp: xpFuerLevel(80) };
    const ganzOben = { xp: xpFuerLevel(100) + 5_000_000 };
    assert.equal(stoerer.xpFuerFang(frueh, "kaefer"), Math.round(800 * stoerer.XP_ANTEIL.kaefer));
    assert.ok(stoerer.xpFuerFang(spaet, "kaefer") > 100 * stoerer.xpFuerFang(frueh, "kaefer"));
    assert.ok(stoerer.xpFuerFang(spaet, "kaefer") > stoerer.xpFuerFang(spaet, "unkraut"));
    assert.ok(stoerer.xpFuerFang(ganzOben, "kaefer") >= stoerer.xpFuerFang(spaet, "kaefer"), "auch auf Level 100 nicht null");
});

test("fangen schiebt den Ernte-Rausch an", () => {
    const st = farm({ "0_0": karotte });
    rausch.ernten(st, 1e12);
    const k = stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0, 0, 0, 0));
    stoerer.fangen(st, k.id, 1e12 + 10_000);
    assert.equal(st.ernteRausch.aktivMs, 10_000 + stoerer.RAUSCH_SCHUB_MS);
});

test("abgelaufene lassen sich nicht mehr fangen und verschwinden", () => {
    const st = farm({ "0_0": karotte });
    const k = stoerer.vielleichtErscheinen(st, 1e12, wuerfel(0, 0, 0, 0));
    const spaet = 1e12 + stoerer.LEBEN_MS + 1;
    assert.equal(stoerer.aktive(st, spaet).length, 0);
    assert.equal(stoerer.fangen(st, k.id, spaet).ok, false);
    assert.equal(st.xp, undefined);
});

test("erfundene id bringt nichts", () => {
    const st = farm({ "0_0": karotte });
    assert.equal(stoerer.fangen(st, "st_gibtsnicht", 1e12).ok, false);
    assert.equal(st.xp, undefined);
});
