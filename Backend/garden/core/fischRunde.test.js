// node --test garden/core/fischRunde.test.js
// Runde vom 21.11.2026: Farbvarianten, Fische im Rucksack, Aquarium, Fisch-Post,
// Leuchtköder nach Level, Erntefest-Stufen mit Rangliste.
const test = require("node:test");
const assert = require("node:assert/strict");
const angeln = require("./angeln");
const { preisFuer, kaufeWerkzeug } = require("./werkzeug");
const { xpFuerLevel } = require("./skills");
const { rucksackFrei } = require("./rucksack");
const { harvestCell } = require("./economy");
const mail = require("../world/mail");
const { erstelleErntefest, STUFEN, ERSTES_NEUES_FEST, RANGLISTE_PLAETZE } = require("../world/erntefest");
const { erntefestZeitraum } = require("./tageszeit");

const neu = () => ({ plotPlants: { "0_0": { seedId: "karotte", singleUse: true } }, fische: [], gold: 0, toolInventory: { hasAngel: true, koederWurm: 99 } });
const fisch = (id, extra = {}) => ({ instanceId: id, fischId: "barsch", rarity: "UNCOMMON", cm: 20, wert: 300, ...extra });

/** Einen Fisch fangen; `zufall` ersetzt Math.random für Größe und Variante. */
function fange(s, zufall) {
    const w = angeln.werfen(s, { koeder: "wurm" }, 0);
    assert.equal(w.ok, true, w.error);
    const r = angeln.ziehen(s, w.wurfId, w.bissIn + 300);
    assert.equal(r.drill, true);
    const echt = Math.random;
    if (zufall) Math.random = zufall;
    try {
        return angeln.einholen(s, w.wurfId, true, w.bissIn + 300 + angeln.ringeMinMs(angeln.RINGE[r.rarity]) + 50);
    } finally { Math.random = echt; }
}

test("Varianten: Chancen ergeben zusammen wenige Prozent, jede hat Namen und Wertfaktor", () => {
    const summe = Object.values(angeln.VARIANTEN).reduce((s, v) => s + v.chance, 0);
    assert.ok(summe > 0.05 && summe < 0.15, `Summe ${summe}`);
    for (const v of Object.values(angeln.VARIANTEN)) assert.ok(v.name && v.wert > 1);
    // Würfel: 0 trifft die erste Variante, knapp unter 1 keine
    assert.equal(angeln.wuerfleVariante(1, () => 0), "albino");
    assert.equal(angeln.wuerfleVariante(1, () => 0.999), null);
    // Verteilung über viele Würfe passt zu den Chancen (±30 %)
    let n = 0; const zahl = {};
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 200000; i++) { const v = angeln.wuerfleVariante(1, rnd); if (v) { n++; zahl[v] = (zahl[v] || 0) + 1; } }
    for (const [id, v] of Object.entries(angeln.VARIANTEN)) {
        const anteil = zahl[id] / 200000;
        assert.ok(Math.abs(anteil - v.chance) < v.chance * 0.3, `${id}: ${anteil}`);
    }
    assert.ok(n > 0);
});

test("Variante und Prachtexemplar erhöhen den Wert und stehen im Fischbuch", () => {
    // Folge der Zufallszahlen in einholen: erst Größe, dann Variante
    const normal = fange(neu(), () => 0.5);
    assert.equal(normal.fang.variante, undefined);
    assert.equal(normal.fang.pracht, undefined);

    const s = neu();
    const folge = [0.5, 0]; // mittlere Größe, erste Variante (Albino)
    const e = fange(s, () => (folge.length ? folge.shift() : 0.5));
    const art = angeln.NACH_ID.get(e.fang.fischId);
    if (!art.kram) {
        assert.equal(e.fang.variante, "albino");
        assert.equal(e.neueVariante, true);
        assert.equal(s.fischbuch[e.fang.fischId].varianten.albino, 1);
        assert.ok(e.fang.wert >= Math.floor(art.mindest * angeln.VARIANTEN.albino.wert));
    } else {
        assert.equal(e.fang.variante, undefined, "der Stiefel bekommt keine Variante");
    }

    const p = fange(neu(), () => 0.999);
    if (!angeln.NACH_ID.get(p.fang.fischId).kram) assert.equal(p.fang.pracht, true);
});

test("Fische belegen Rucksackplätze: voller Rucksack lässt weder auswerfen noch ernten", () => {
    const s = neu();
    s.inventoryMaxSlots = 50;
    s.fische = Array.from({ length: 49 }, (_, i) => fisch(`f${i}`));
    assert.equal(rucksackFrei(s), 1);
    assert.ok(fange(s).fang, "der 50. Platz ist noch frei");
    assert.equal(rucksackFrei(s), 0);
    const koeder = s.toolInventory.koederWurm;
    const w = angeln.werfen(s, { koeder: "wurm" }, 0);
    assert.equal(w.ok, false);
    assert.match(w.error, /Rucksack/);
    assert.equal(s.toolInventory.koederWurm, koeder, "abgelehnter Wurf kostet keinen Köder");
    // Ernte: derselbe Zähler
    const ernte = harvestCell({ ...s, plotPlants: { "0_0": { seedId: "karotte", singleUse: true, plantedAt: 0, growthMs: 1, cellX: 0, cellY: 0 } } }, "0_0", 1e12);
    assert.equal(ernte.ok, false);
    assert.match(ernte.error, /Rucksack voll/);
});

test("Aquarium: nur mit Kauf, höchstens AQUARIUM_MAX, kein Stiefel, kostet keinen Rucksackplatz", () => {
    const s = neu();
    s.fische = [fisch("a"), fisch("stiefel", { fischId: "stiefel", rarity: "COMMON" }), ...Array.from({ length: angeln.AQUARIUM_MAX }, (_, i) => fisch(`x${i}`))];
    assert.equal(angeln.aquariumRein(s, "a").ok, false, "ohne Aquarium geht nichts hinein");
    assert.equal(angeln.aquariumAnsicht(s), null);
    s.gold = 30_000_000;
    assert.equal(kaufeWerkzeug(s, "aquarium").ok, true);
    assert.equal(s.gold, 5_000_000);
    assert.equal(kaufeWerkzeug(s, "aquarium").ok, false, "nur einmal");
    assert.equal(angeln.aquariumRein(s, "stiefel").ok, false);
    const belegt = s.fische.length;
    assert.equal(angeln.aquariumRein(s, "a").ok, true);
    assert.equal(s.fische.length, belegt - 1);
    assert.equal(s.aquarium.length, 1);
    for (let i = 0; i < angeln.AQUARIUM_MAX - 1; i++) assert.equal(angeln.aquariumRein(s, `x${i}`).ok, true);
    assert.equal(angeln.aquariumRein(s, `x${angeln.AQUARIUM_MAX - 1}`).ok, false, "voll");
    // Besucher sehen Art und Variante, keinen Wert
    const sicht = angeln.aquariumAnsicht(s);
    assert.equal(sicht.fische.length, angeln.AQUARIUM_MAX);
    assert.equal(sicht.fische[0].wert, undefined);
    // Zurück in den Rucksack braucht einen freien Platz
    s.inventoryMaxSlots = 50;
    s.inventory = Array.from({ length: 50 - s.fische.length }, (_, i) => ({ instanceId: `s${i}` }));
    assert.equal(angeln.aquariumRaus(s, "a").ok, false);
    s.inventory.pop();
    assert.equal(angeln.aquariumRaus(s, "a").ok, true);
    assert.equal(s.aquarium.length, angeln.AQUARIUM_MAX - 1);
    assert.equal(angeln.aquariumRaus(s, "a").ok, false, "ist nicht mehr drin");
});

test("Fisch-Post: Fisch wandert samt Variante und Wert, braucht beim Empfänger Platz", () => {
    const farmen = new Map();
    const von = { twitchLogin: "anna", gold: 0, fische: [fisch("a", { variante: "gold", wert: 5000, pracht: true }), fisch("b")] };
    const an = { twitchLogin: "ben", gold: 0, fische: [], inventoryMaxSlots: 50, inventory: Array.from({ length: 50 }, (_, i) => ({ instanceId: `s${i}` })) };
    farmen.set("1", von); farmen.set("2", an);
    assert.equal(mail.sendMail(farmen, { fromTwitchId: "1", fromLogin: "anna", toLogin: "ben", fischIds: ["gibtsnicht"] }).ok, false);
    assert.equal(von.fische.length, 2, "abgelehnt nimmt nichts weg");
    const r = mail.sendMail(farmen, { fromTwitchId: "1", fromLogin: "anna", toLogin: "ben", fischIds: ["a", "a"] });
    assert.equal(r.ok, true, r.error);
    assert.deepEqual(von.fische.map((f) => f.instanceId), ["b"], "doppelte Kennung verschickt nur einen");
    assert.equal(r.mail.fische.length, 1);
    // Voller Rucksack: Sendung bleibt liegen
    const voll = mail.claimMail(farmen, "2", r.mail.id);
    assert.equal(voll.ok, false);
    assert.equal(an.mailbox.length, 1);
    an.inventory.pop();
    const ok = mail.claimMail(farmen, "2", r.mail.id);
    assert.equal(ok.ok, true, ok.error);
    assert.equal(an.fische.length, 1);
    assert.equal(an.fische[0].variante, "gold");
    assert.equal(an.fische[0].wert, 5000);
    assert.equal(an.fische[0].pracht, true);
    assert.notEqual(an.fische[0].instanceId, "a");
    assert.equal(an.mailbox.length, 0);
});

test("Leuchtköder: Preis wächst mit dem Level, der Acker-Preis gilt, wenn er höher ist", () => {
    const aufLevel = (l) => ({ xp: xpFuerLevel(l) });
    assert.equal(preisFuer(aufLevel(1), "koeder_leucht"), 300_000, "Anfang unverändert");
    assert.equal(preisFuer(aufLevel(11), "koeder_leucht"), 300_000);
    assert.equal(preisFuer(aufLevel(21), "koeder_leucht"), 3_000_000);
    assert.equal(preisFuer(aufLevel(50), "koeder_leucht"), preisFuer(aufLevel(90), "koeder_leucht"), "ab Level 50 fest");
    assert.ok(preisFuer(aufLevel(50), "koeder_leucht") > 2_000_000_000);
    // Würmer und Teig bleiben, wie sie waren
    assert.equal(preisFuer(aufLevel(50), "koeder_wurm"), 500);
    assert.equal(preisFuer(aufLevel(50), "koeder_teig"), 30_000);
});

test("Erntefest: ab dem Fest vom 27.11. Ziel ab 500.000 und Gold ab 100.000, Rangliste mit eigenem Platz", () => {
    assert.deepEqual(STUFEN.map((s) => s.ab), [100_000, 20_000, 2_000]);
    const farmen = new Map();
    const fest = erstelleErntefest(farmen);
    // Samstag, 28.11.2026, mittags UTC — im ersten Fest mit den neuen Zahlen
    const jetzt = Date.UTC(2026, 10, 28, 12);
    const z = erntefestZeitraum(jetzt);
    assert.equal(z.aktiv, true);
    assert.equal(z.festId, ERSTES_NEUES_FEST);
    for (let i = 0; i < RANGLISTE_PLAETZE + 5; i++) {
        farmen.set(String(i), { twitchLogin: `farmer${i}`, updatedAt: jetzt, erntefest: { festId: z.festId, punkte: (i + 1) * 1000, abgeholt: false } });
    }
    const letzter = farmen.get("0"); // 1.000 Punkte, letzter Platz
    const u = fest.uebersicht(letzter, jetzt);
    assert.equal(u.rangliste.length, RANGLISTE_PLAETZE);
    assert.equal(u.rangliste[0].name, `farmer${RANGLISTE_PLAETZE + 4}`);
    assert.ok(u.rangliste[0].punkte > u.rangliste[1].punkte);
    assert.equal(u.meinPlatz, RANGLISTE_PLAETZE + 5);
    assert.equal(u.teilnehmer, RANGLISTE_PLAETZE + 5);
    assert.equal(u.ziel, 500_000, "fest, auch mit 25 aktiven Farmern");
    assert.deepEqual(u.stufen.map((s) => s.ab), [2_000, 20_000, 100_000]);
    assert.equal(fest.uebersicht(farmen.get(String(RANGLISTE_PLAETZE + 4)), jetzt).meinPlatz, 1);
    // Wer nicht mitmacht, hat keinen Platz
    assert.equal(fest.uebersicht({ twitchLogin: "zuschauer" }, jetzt).meinPlatz, null);
});

test("Erntefest: das laufende Fest vom 20.11. rechnet weiter mit dem alten Ziel und den alten Stufen", () => {
    const farmen = new Map();
    const fest = erstelleErntefest(farmen);
    const jetzt = Date.UTC(2026, 10, 21, 12);
    const z = erntefestZeitraum(jetzt);
    assert.ok(z.festId < ERSTES_NEUES_FEST);
    const st = { twitchLogin: "anna", updatedAt: jetzt, erntefest: { festId: z.festId, punkte: 12_000, abgeholt: false } };
    farmen.set("1", st);
    const u = fest.uebersicht(st, jetzt);
    assert.equal(u.stufe, "gold");
    assert.ok(u.ziel < 500_000, "noch das alte, kleinere Ziel");
    assert.deepEqual(u.stufen.map((s) => s.ab), [200, 2_000, 10_000]);
    // Nach dem Fest abholbar — weiterhin als Gold
    const danach = fest.uebersicht(st, Date.UTC(2026, 10, 24, 12));
    assert.equal(danach.abholbar.stufe, "gold");
});
