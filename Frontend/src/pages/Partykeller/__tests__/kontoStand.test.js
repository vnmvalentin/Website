// npm test -- Partykeller — Musiksammlung am Konto (kontoStand.js): zwei Geräte zusammenführen, ohne dass Gelöschtes
// zurückkommt oder Neueres verloren geht.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FAVORITEN_FREI, FAVORITEN_MAX, ORDNER_FREI, ORDNER_VIP, OUTFIT_FREI, OUTFIT_PLAETZE, favoritFrei, fuehreZusammen, sauberAussehen, sauberOutfits, istLeer, leseDropzeit, normalisiere, ordnerFrei, zeigeDropzeit } from "../kontoStand.js";

const A = "aaaaaaaaaaa";
const B = "bbbbbbbbbbb";
const C = "ccccccccccc";

test("Unsinn wird aussortiert: fremde IDs, Tempo außerhalb der Grenzen, doppelte Favoriten", () => {
  const s = normalisiere({
    favoriten: [{ id: A, titel: "Eins" }, { id: "kurz" }, { id: A, titel: "doppelt" }, null],
    takte: { [A]: { tempo: 172.4, rel: 12.6 }, [B]: { tempo: 999 }, quatsch: { tempo: 120 } },
    weg: { f: { [C]: 5, x: 9 }, t: "nein" },
  });
  assert.deepEqual(s.favoriten, [{ id: A, titel: "Eins", t: 0 }]);
  assert.deepEqual(s.takte, { [A]: { tempo: 172, rel: 13, t: 0 } });
  assert.deepEqual(s.weg, { f: { [C]: 5 }, t: {}, d: {} });
  assert.equal(istLeer(normalisiere(null)), true);
  assert.equal(istLeer(s), false);
});

test("Zwei Geräte: Favoriten beider kommen zusammen, die neuesten zuerst; je Lied gilt das zuletzt gesetzte Tempo", () => {
  const konto = { favoriten: [{ id: A, titel: "Eins", t: 100 }], takte: { [A]: { tempo: 150, rel: 0, t: 100 } } };
  const browser = { favoriten: [{ id: B, titel: "Zwei", t: 300 }, { id: A, titel: "", t: 50 }], takte: { [A]: { tempo: 172, rel: 40, t: 200 }, [B]: { tempo: 160, rel: 0, t: 10 } } };
  const z = fuehreZusammen(konto, browser);
  assert.deepEqual(z.favoriten.map((f) => [f.id, f.titel]), [[B, "Zwei"], [A, "Eins"]]);
  assert.deepEqual(z.takte[A], { tempo: 172, rel: 40, t: 200 });
  assert.equal(z.takte[B].tempo, 160);
  // die Reihenfolge der Geräte ändert nichts
  assert.deepEqual(fuehreZusammen(browser, konto), z);
});

test("Gelöschtes bleibt gelöscht — außer es wurde danach wieder hinzugefügt", () => {
  const handy = { favoriten: [], takte: {}, weg: { f: { [A]: 500 }, t: { [A]: 500 } } };
  const rechner = { favoriten: [{ id: A, titel: "Eins", t: 100 }, { id: B, titel: "Zwei", t: 100 }], takte: { [A]: { tempo: 150, rel: 0, t: 100 } } };
  const z = fuehreZusammen(handy, rechner);
  assert.deepEqual(z.favoriten.map((f) => f.id), [B], "am Handy entfernt: kommt vom Rechner nicht zurück");
  assert.deepEqual(z.takte, {});
  assert.equal(z.weg.f[A], 500, "die Löschung bleibt gemerkt, für das nächste Gerät");
  // später wieder als Favorit gemerkt: der neuere Eintrag gewinnt, die alte Löschung verschwindet
  const wieder = fuehreZusammen(z, { favoriten: [{ id: A, titel: "Eins", t: 900 }], takte: { [A]: { tempo: 170, rel: 0, t: 900 } } });
  assert.deepEqual(wieder.favoriten.map((f) => f.id), [A, B]);
  assert.equal(wieder.takte[A].tempo, 170);
  assert.deepEqual(wieder.weg, { f: {}, t: {}, d: {} });
});

test("Alte Einträge ohne Zeit (vor dem Konto-Abgleich) gehen nicht verloren; die Liste bleibt begrenzt", () => {
  const alt = { favoriten: [{ id: A, titel: "Eins" }, { id: B, titel: "Zwei" }], takte: { [A]: { tempo: 150, rel: 0 } } };
  const z = fuehreZusammen(null, alt);
  assert.deepEqual(z.favoriten.map((f) => f.id), [A, B], "Reihenfolge bleibt");
  assert.equal(z.takte[A].tempo, 150);
  const viele = { favoriten: Array.from({ length: 540 }, (_, i) => ({ id: `id${String(i).padStart(9, "0")}`, titel: "", t: i + 1 })) };
  const voll = fuehreZusammen(viele, alt);
  assert.equal(voll.favoriten.length, FAVORITEN_MAX);
  assert.equal(voll.favoriten[0].t, 540, "die neuesten bleiben");
  // ohne VIP-Pass 20 Favoriten und 3 Ordner, mit Pass 100 und 10 — Vorhandenes bleibt in jedem Fall
  assert.deepEqual([favoritFrei(19, false), favoritFrei(20, false), favoritFrei(20, true), favoritFrei(99, true), favoritFrei(FAVORITEN_MAX, true)], [true, false, true, true, false]);
  assert.deepEqual([ordnerFrei(2, false), ordnerFrei(3, false), ordnerFrei(3, true), ordnerFrei(9, true), ordnerFrei(10, true)], [true, false, true, true, false]);
  assert.deepEqual([FAVORITEN_FREI, FAVORITEN_MAX, ORDNER_FREI, ORDNER_VIP], [20, 100, 3, 10]);
});

test("Ordner: der Name hängt am Favoriten; beim Zusammenführen gewinnt, wo zuletzt sortiert wurde — auch „ohne Ordner“", () => {
  const s = normalisiere({ favoriten: [{ id: A, titel: "Eins", t: 1, o: "  Hard   tech <b> " }, { id: B, t: 1, o: "" }, { id: C, t: 1, o: "x".repeat(60) }] });
  assert.deepEqual(s.favoriten[0], { id: A, titel: "Eins", t: 1, o: "Hard tech b" });
  assert.equal("o" in s.favoriten[1], false, "leer = ohne Ordner");
  assert.equal(s.favoriten[2].o.length, 24);
  // am Rechner in einen Ordner gelegt (neuer), am Handy steht das Lied noch ohne Ordner
  const z = fuehreZusammen({ favoriten: [{ id: A, titel: "Eins", t: 100 }] }, { favoriten: [{ id: A, titel: "", t: 200, o: "Schlager" }] });
  assert.deepEqual(z.favoriten, [{ id: A, titel: "Eins", t: 200, o: "Schlager" }]);
  // später am Handy wieder herausgenommen: das Neuere gewinnt, der Ordner ist weg
  const y = fuehreZusammen({ favoriten: [{ id: A, titel: "Eins", t: 300 }] }, z);
  assert.equal("o" in y.favoriten[0], false);
});

test("Dropzeit: je Lied eine Stelle; das neuere Gerät gewinnt, Gelöschtes bleibt gelöscht, alte Stände ohne Dropzeiten gehen", () => {
  const s = normalisiere({ drops: { [A]: { s: 83.46, t: 5 }, [B]: 62, [C]: { s: 2 }, quatsch: { s: 30 } } });
  assert.deepEqual(s.drops, { [A]: { s: 83.5, t: 5 }, [B]: { s: 62, t: 0 } }, "auf Zehntel; nackte Zahl aus der ersten Fassung; zu früh und fremde ID fallen weg");
  assert.equal(istLeer(s), false);
  const konto = { drops: { [A]: { s: 60, t: 100 } } };
  const browser = { drops: { [A]: { s: 75, t: 200 }, [B]: { s: 30, t: 50 } } };
  const z = fuehreZusammen(konto, browser);
  assert.equal(z.drops[A].s, 75);
  assert.equal(z.drops[B].s, 30);
  assert.deepEqual(fuehreZusammen(browser, konto), z);
  // am Handy gelöscht: kommt vom Rechner nicht zurück — bis man sie neu einträgt
  const weg = fuehreZusammen({ weg: { d: { [A]: 500 } } }, z);
  assert.equal(A in weg.drops, false);
  assert.equal(weg.weg.d[A], 500);
  const wieder = fuehreZusammen(weg, { drops: { [A]: { s: 90, t: 900 } } });
  assert.equal(wieder.drops[A].s, 90);
  assert.deepEqual(wieder.weg.d, {});
  // ein Stand aus der Zeit vor den Dropzeiten
  assert.deepEqual(fuehreZusammen({ favoriten: [{ id: A, titel: "Eins", t: 1 }] }, null).drops, {});
});

test("Dropzeit eintippen: Sekunden oder Minuten:Sekunden, leer löscht, Unsinn wird abgelehnt", () => {
  assert.equal(leseDropzeit("83"), 83);
  assert.equal(leseDropzeit("1:23"), 83);
  assert.equal(leseDropzeit(" 1:23,5 "), 83.5);
  assert.equal(leseDropzeit(""), 0);
  assert.equal(leseDropzeit("2"), null, "zu nah am Anfang");
  assert.equal(leseDropzeit("1:75"), null);
  assert.equal(leseDropzeit("abc"), null);
  assert.equal(zeigeDropzeit(83), "1:23");
  assert.equal(zeigeDropzeit(83.5), "1:23,5");
  assert.equal(zeigeDropzeit(9), "0:09");
  assert.equal(leseDropzeit(zeigeDropzeit(125.3)), 125.3);
});

test("Aussehen am Konto: der neuere Block gewinnt als Ganzes; ein frischer Browser (Zeit 1) verliert gegen das Konto", () => {
  const blau = { name: "Anna", skin: { farbe: 3, hut: 2 }, stab: 2, stabFarbe: 2, teile: { kopf: 1 }, t: 5000 };
  const rot = { name: "Anna B", skin: { farbe: 7, hut: 0 }, stab: 0, stabFarbe: 1, teile: { hals: 2 }, t: 9000 };
  const frisch = { name: "Gast 12", skin: { farbe: 1 }, stab: 0, stabFarbe: 1, teile: {}, t: 1 };
  assert.deepEqual(fuehreZusammen({ aussehen: blau }, { aussehen: rot }).aussehen.skin, rot.skin);
  assert.deepEqual(fuehreZusammen({ aussehen: rot }, { aussehen: blau }).aussehen.name, "Anna B");
  const z = fuehreZusammen({ aussehen: blau }, { aussehen: frisch });
  assert.deepEqual([z.aussehen.name, z.aussehen.skin, z.aussehen.stab, z.aussehen.teile.kopf], ["Anna", blau.skin, 2, 1], "nichts vom frischen Browser mischt sich hinein");
  // am Konto liegt noch nichts: der erste Browser legt sein Aussehen an
  assert.equal(fuehreZusammen({}, { aussehen: frisch }).aussehen.name, "Gast 12");
  // zwei frische Browser: bei gleicher Zeit bleibt, was am Konto liegt
  assert.equal(fuehreZusammen({ aussehen: { ...frisch, name: "Konto" } }, { aussehen: frisch }).aussehen.name, "Konto");
  // alte Stände ohne Aussehen gehen weiter und bekommen keins angedichtet
  assert.equal("aussehen" in fuehreZusammen({ favoriten: [] }, { favoriten: [] }), false);
  assert.equal("aussehen" in normalisiere({ favoriten: [] }), false);
});

test("Aussehen: Unsinn fällt weg, Stücke und Stäbe werden geprüft", () => {
  assert.equal(sauberAussehen(null), null);
  assert.equal(sauberAussehen({ name: "x", skin: { a: 1 } }), null, "ohne Zeit");
  assert.equal(sauberAussehen({ name: "x", skin: "rot", t: 5 }), null, "Blob muss ein Objekt sein");
  assert.equal(sauberAussehen({ name: "x", skin: { a: "y".repeat(3000) }, t: 5 }), null, "zu groß");
  const a = sauberAussehen({ name: "  Ein   sehr langer Name mit <b> darin  ", skin: { farbe: 2 }, stab: 99, teile: { kopf: 99, hals: 2, fremd: 1 }, t: 7.9 });
  assert.equal(a.name.length <= 20 && !a.name.includes("<"), true);
  assert.deepEqual([a.stab, a.stabFarbe, a.teile.kopf, a.teile.hals, a.t, "fremd" in a.teile], [0, 1, 0, 2, 7, false]);
});

test("Outfits (Runde 53): immer drei Plätze, Unsinn fällt weg; sie reisen mit dem Aussehen und gewinnen mit ihm", () => {
  const leer = sauberOutfits(null);
  assert.deepEqual(leer, [null, null, null]);
  assert.equal(OUTFIT_PLAETZE, 3);
  assert.equal(OUTFIT_FREI, 1);
  const o = sauberOutfits([{ name: " Party <b> ", skin: { farbe: 2 }, stab: 99, teile: { kopf: 99, hals: 2 } }, "Unsinn", { skin: "rot" }, { skin: { farbe: 1 } }]);
  assert.equal(o.length, 3, "nie mehr als drei");
  assert.equal(o[0].name.includes("<"), false);
  assert.deepEqual([o[0].stab, o[0].teile.kopf, o[0].teile.hals], [0, 0, 2]);
  assert.deepEqual([o[1], o[2]], [null, null]);
  assert.equal(sauberOutfits([{ skin: { farbe: 1 } }])[0].name, "Outfit 1", "ohne Namen: Nummer");
  // mit dem Aussehen: der neuere Block bringt seine Outfits mit; ohne Outfits kein Feld
  const alt = { name: "A", skin: { farbe: 1 }, teile: {}, t: 100, outfits: [{ name: "alt", skin: { farbe: 1 }, teile: {} }] };
  const neu = { name: "A", skin: { farbe: 2 }, teile: {}, t: 200, outfits: [null, { name: "neu", skin: { farbe: 2 }, teile: {} }] };
  const z = fuehreZusammen({ aussehen: alt }, { aussehen: neu });
  assert.deepEqual(z.aussehen.outfits.map((x) => x?.name ?? null), [null, "neu", null]);
  assert.equal("outfits" in sauberAussehen({ name: "x", skin: { a: 1 }, t: 5 }), false);
});
