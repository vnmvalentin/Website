// npm test -- Partykeller — Kleidung aus Runde 53: Plätze im Menü, Haarfarbe, Andenken, Saison-Stücke, Partner-Shirts, Sets
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { treueAb } from "../treue.js";
import { ANDENKEN, GRUPPEN, HAAR_FARBEN, LADEN, NUR_ADMIN, PARTNER, TEILE, andenkenVon, haarFarbe, jetztKaufbar, ladenStueck, nurAndenken, nurVip, versteckt } from "../teile.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const { PARTYKELLER_ARTIKEL, PK_SETS } = require("../../../../../Backend/laden/katalogPartykeller.js");

test("jeder Platz steht genau einmal in einer Gruppe des Menüs", () => {
  const gesehen = new Map();
  for (const g of GRUPPEN) for (const [platz] of g.plaetze) gesehen.set(platz, (gesehen.get(platz) || 0) + 1);
  for (const platz of Object.keys(TEILE)) assert.equal(gesehen.get(platz), 1, platz);
  for (const g of GRUPPEN.filter((x) => !x.nurAdmin)) for (const [platz] of g.plaetze) assert.equal(NUR_ADMIN.has(platz), false);
});

test("neue Plätze wie am Server; Haarfarbe und Bart für alle, alles andere aus dem Laden", () => {
  for (const [platz, n] of Object.entries(server.TEILE_KLEIDUNG)) assert.equal(TEILE[platz].length, n, platz);
  for (const platz of ["haarfarbe", "bart"]) {
    assert.equal(LADEN[platz], undefined, platz);
    for (let nr = 1; nr <= TEILE[platz].length; nr += 1) assert.equal(server.sauberTeile({ [platz]: nr })[platz], nr);
  }
  for (const platz of ["gesicht", "ohr", "oberteil", "jacke", "handschuhe", "schmuck", "tattoo", "guertel", "fluegel", "beine", "struempfe", "schuhe"]) {
    // (Treue-Stücke — Runde 60, treue.js — gibt es nur über die Monate mit VIP-Pass, nicht im Laden)
    for (let nr = 1; nr <= TEILE[platz].length; nr += 1) assert.ok(ladenStueck(platz, nr) || treueAb(platz, nr), `${platz} ${nr} im Laden`);
  }
  // Frisuren frei; der Server lässt auch die alten langen Haare 1–5 durch (Browser mit altem Stand — Runde 72)
  for (let nr = 1; nr <= TEILE.haare.length; nr += 1) assert.equal(server.sauberTeile({ haare: nr }).haare, nr);
});

test("Haar- und Bartfarbe: gewählte Haarfarbe vor der Farbe der langen Haare, sonst braun", () => {
  assert.equal(haarFarbe({}), HAAR_FARBEN[1]);
  assert.equal(haarFarbe({ haare: 4 }), HAAR_FARBEN[3]);
  assert.equal(haarFarbe({ haare: 4, haarfarbe: 7 }), HAAR_FARBEN[6]);
  assert.equal(haarFarbe({ haare: 8 }), HAAR_FARBEN[1]);
  assert.equal(HAAR_FARBEN.length, TEILE.haarfarbe.length);
});

test("Andenken: wie am Server, nicht im Laden, keine VIP-Stücke, versteckt bis man sie hat", () => {
  assert.deepEqual(ANDENKEN, server.TEILE_ANDENKEN);
  for (const [nr, art] of Object.entries(ANDENKEN.kopf)) {
    assert.equal(andenkenVon("kopf", Number(nr)), art);
    assert.equal(ladenStueck("kopf", Number(nr)), null);
    assert.equal(nurVip("kopf", Number(nr)), false);
    assert.equal(versteckt("kopf", Number(nr), new Set()), true);
    assert.equal(versteckt("kopf", Number(nr), new Set([art])), false);
    assert.equal(versteckt("kopf", Number(nr), new Set(), true), false, "der Betreiber sieht alle");
  }
  assert.deepEqual(nurAndenken({ kopf: 12, brille: 1 }, new Set()), { kopf: 0, brille: 1 });
  assert.deepEqual(nurAndenken({ kopf: 12 }, new Set(["feuerwehr"])), { kopf: 12 });
});

test("Saison-Stücke: nur in ihrem Zeitraum kaufbar; im Katalog derselbe Zeitraum", () => {
  const katalog = new Map(PARTYKELLER_ARTIKEL.map((a) => [a.id, a]));
  assert.equal(jetztKaufbar("kopf", 15, new Date(2026, 11, 24)), true, "Weihnachtsmütze an Heiligabend");
  assert.equal(jetztKaufbar("kopf", 15, new Date(2026, 10, 30)), false, "im November nicht");
  assert.equal(jetztKaufbar("kopf", 16, new Date(2026, 9, 31)), true, "Kürbis an Halloween");
  assert.equal(jetztKaufbar("kopf", 16, new Date(2026, 10, 1)), false);
  assert.equal(jetztKaufbar("kopf", 6, new Date(2026, 5, 1)), true, "ohne Saison immer");
  for (const nr of [15, 16]) assert.deepEqual(katalog.get(ladenStueck("kopf", nr).id).saison, ladenStueck("kopf", nr).saison);
});

test("Partner-Shirts: Paare gegenseitig, beide Hälften im Laden mit eigenem Artikel", () => {
  for (const [a, b] of Object.entries(PARTNER)) {
    assert.equal(PARTNER[b], Number(a));
    assert.ok(TEILE.oberteil[Number(a) - 1].startsWith("Partner-Shirt"));
    assert.notEqual(ladenStueck("oberteil", Number(a)).id, ladenStueck("oberteil", b).id);
  }
});

test("Sets: nur Stücke, die es im Katalog gibt; Rabatt zwischen 0 und 50 %", () => {
  const ids = new Set(PARTYKELLER_ARTIKEL.map((a) => a.id));
  for (const s of PK_SETS) {
    assert.match(s.id, /^pk-set-/);
    assert.ok(s.teile.length >= 2, s.id);
    for (const id of s.teile) assert.ok(ids.has(id), `${s.id}: ${id}`);
    assert.ok(s.rabatt > 0 && s.rabatt <= 0.5);
  }
  for (const name of ["cowboy", "pirat", "80er", "gala", "strand"]) assert.ok(PK_SETS.some((s) => s.id === `pk-set-${name}`), name);
});
