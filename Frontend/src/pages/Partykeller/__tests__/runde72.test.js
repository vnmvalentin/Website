// npm test -- Partykeller — Runde 72 (3.12.2026): eigene Regler für Wetter, Tornado und Ufo, Pool, Bällebad, Hüpfburg
// und die Lukas-Glocke; lange Haare ohne eigene Farbe (die Farbe kommt nur noch vom Platz „haarfarbe“).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { TON_GRUPPEN, sauberToene, tonKarte } from "../toene.js";
import { ALTE_HAARE, HAAR_FARBEN, LANGE_HAARE, TEILE, ersetzt, haarFarbe, sauberTeile } from "../teile.js";
import { zufallsOutfit } from "../umkleide.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");

test("Neue Regler: Wetter, Tornado/Ufo, Pool, Bällebad, Hüpfburg, Glocke — je mit eigenem Namen", () => {
  const nach = Object.fromEntries(TON_GRUPPEN.map((g) => [g.id, g]));
  for (const [id, namen] of Object.entries({ wetter: ["regen", "donner"], sturm: ["sturm", "ufo"], pool: ["platsch-1", "platsch-2"], baelle: ["baellebad"], huepfburg: ["huepfburg"], lukas: ["glocke"] })) {
    assert.ok(nach[id], id);
    assert.deepEqual(nach[id].aufnahmen, namen, id);
    assert.equal(sauberToene(null)[id], 100, `${id} von Haus aus voll`);
  }
  const karte = tonKarte({ wetter: 30, sturm: 0, huepfburg: 55 });
  assert.equal(karte.regen, 0.3);
  assert.equal(karte.donner, 0.3);
  assert.equal(karte.sturm, 0);
  assert.equal(karte.ufo, 0);
  assert.equal(karte.huepfburg, 0.55);
  // die Kissen-Aufnahme bleibt beim Sofa: die Hüpfburg spielt sie unter ihrem eigenen Namen
  assert.equal(karte["kissen-1"], 1);
});

test("Der Klang-Regler schaltet den Namen um: probe(…, { als }) im Klang-Modul", async () => {
  const fs = await import("node:fs");
  const quelle = fs.readFileSync(new URL("../../Spieleabend/sound.js", import.meta.url), "utf8");
  assert.match(quelle, /einzel\(als \?\? name\)/);
  for (const name of ["huepfburg", "baellebad"]) assert.match(quelle, new RegExp(`als: "${name}"`), name);
  for (const name of ["sturm", "ufo", "glocke"]) assert.match(quelle, new RegExp(`einzel\\("${name}"\\)`), name);
  assert.match(quelle, /einzel\(PARTY\.regen\[0\]\)/);
});

test("Lange Haare: eine Frisur ohne Farbe, die alten mit fester Farbe stehen nicht mehr zur Wahl", () => {
  assert.equal(TEILE.haare[LANGE_HAARE - 1], "Lange Haare");
  for (let nr = 1; nr <= TEILE.haare.length; nr += 1) assert.equal(ersetzt("haare", nr), ALTE_HAARE.has(nr), String(nr));
  assert.equal(ersetzt("haarfarbe", 1), false);
  // ohne Haarfarbe braun wie die anderen Frisuren, sonst die gewählte
  assert.equal(haarFarbe({ haare: LANGE_HAARE }), HAAR_FARBEN[1]);
  assert.equal(haarFarbe({ haare: LANGE_HAARE, haarfarbe: 7 }), HAAR_FARBEN[6]);
  // der Zufall greift nie zu den alten
  const darf = (platz, nr) => !ersetzt(platz, nr);
  for (let i = 0; i < 200; i += 1) assert.equal(ALTE_HAARE.has(zufallsOutfit(sauberTeile(null), darf).haare), false);
});

test("Alte Speicherstände: lange Haare in Farbe → „Lange Haare“ mit derselben Farbe; gewählte Haarfarbe gewinnt", () => {
  for (const nr of ALTE_HAARE) {
    const t = sauberTeile({ haare: nr });
    assert.equal(t.haare, LANGE_HAARE);
    assert.equal(t.haarfarbe, nr, `Farbe von ${TEILE.haare[nr - 1]}`);
    assert.equal(haarFarbe(t), haarFarbe({ haare: nr }), "sieht aus wie vorher");
  }
  assert.deepEqual([sauberTeile({ haare: 3, haarfarbe: 7 }).haare, sauberTeile({ haare: 3, haarfarbe: 7 }).haarfarbe], [LANGE_HAARE, 7]);
  // andere Frisuren bleiben, wie sie sind
  for (const nr of [6, 7, 8, 9, 10, LANGE_HAARE]) assert.deepEqual([sauberTeile({ haare: nr }).haare, sauberTeile({ haare: nr }).haarfarbe], [nr, 0]);
  // zweimal sauber machen ändert nichts mehr
  const einmal = sauberTeile({ haare: 4, bart: 2 });
  assert.deepEqual(sauberTeile(einmal), einmal);
});

test("Server: kennt „Lange Haare“ und lässt sie für alle durch", () => {
  assert.equal(server.sauberTeile({ haare: LANGE_HAARE, haarfarbe: 3 }).haare, LANGE_HAARE);
  assert.equal(server.sauberTeile({ haare: LANGE_HAARE + 1 }).haare, 0);
});
