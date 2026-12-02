// npm test -- Partykeller — Himmel über dem offenen Dach (himmel.js): Figuren der Laser und Fontänen im Takt; dazu
// die Bilder der Drohnen-Schau und die Betreiber-Outfits in der Liste der Party-Sachen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIGUR_SCHLAEGE, FONTAENE_ALLE, LASER_FIGUREN, fontaeneAn, laserFigur } from "../himmel.js";
import { DROHNEN, drohnenBilder } from "../flug.js";
import { GRUPPEN, NUR_ADMIN, TEILE, sauberTeile } from "../teile.js";

test("Laser-Figuren wechseln alle 16 Schläge und beginnen danach wieder von vorn", () => {
  const namen = LASER_FIGUREN.map((_, i) => laserFigur(i * FIGUR_SCHLAEGE + 8, 0).name);
  assert.deepEqual(namen, LASER_FIGUREN);
  assert.equal(laserFigur(LASER_FIGUREN.length * FIGUR_SCHLAEGE + 8, 0).nr, 0);
});

test("Laser-Figuren blenden am Wechsel aus und sind in der Mitte voll da", () => {
  assert.equal(laserFigur(0, 0).blende, 0);
  assert.equal(laserFigur(8, 0).blende, 1);
  assert.ok(laserFigur(FIGUR_SCHLAEGE - 0.001, 0).blende < 0.02);
});

test("Laser-Figuren laufen ohne Musik nach der Uhr (zwei Schläge je Sekunde) und vertragen Unsinn", () => {
  assert.equal(laserFigur(null, 12).name, LASER_FIGUREN[1]);
  assert.equal(laserFigur(undefined, NaN).nr, 0);
  assert.equal(laserFigur(-3, 0).nr, LASER_FIGUREN.length - 1);
});

test("Fontänen sprühen einen Schlag lang, alle acht Schläge", () => {
  const an = Array.from({ length: FONTAENE_ALLE * 2 }, (_, i) => fontaeneAn(i + 0.5, 0));
  assert.equal(an.filter(Boolean).length, 2);
  assert.equal(an[0], true);
  assert.equal(an[1], false);
  assert.equal(an[FONTAENE_ALLE], true);
});

test("Drohnen-Schau: sechs Bilder, jedes mit genau so vielen Punkten wie Drohnen, alle im Feld", () => {
  const bilder = drohnenBilder();
  assert.deepEqual(bilder.map((b) => b.name), ["Herz", "Stern", "Smiley", "Note", "Blitz", "Krone"]);
  for (const b of bilder) {
    assert.equal(b.punkte.length, DROHNEN, b.name);
    for (const [x, y] of b.punkte) assert.ok(Math.abs(x) <= 1.05 && Math.abs(y) <= 1.1, `${b.name}: ${x} | ${y}`);
  }
});

test("Betreiber-Outfits: eigener Platz hinten in der Liste, eigene Gruppe nur für den Betreiber", () => {
  // (seit Runde 53 stehen Kleidung und Effekte als weitere Plätze dahinter — es zählt nur, dass es den Platz gibt)
  assert.ok(Array.isArray(TEILE.chef) && TEILE.chef.length > 0);
  assert.equal(NUR_ADMIN.has("chef"), true);
  const gruppe = GRUPPEN.find((g) => g.plaetze.some(([platz]) => platz === "chef"));
  assert.equal(gruppe.nurAdmin, true);
  // jeder andere Platz bleibt für alle
  for (const g of GRUPPEN.filter((x) => !x.nurAdmin)) for (const [platz] of g.plaetze) assert.equal(NUR_ADMIN.has(platz), false);
  // alle Browser müssen sie am Betreiber zeichnen können: die Prüfung im Browser lässt sie durch
  assert.equal(sauberTeile({ chef: TEILE.chef.length }).chef, TEILE.chef.length);
  assert.equal(sauberTeile({ chef: TEILE.chef.length + 1 }).chef, 0);
});
