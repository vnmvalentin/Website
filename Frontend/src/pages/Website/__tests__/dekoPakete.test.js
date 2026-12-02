// npm test -- Website — Deko-Pakete der Farm (Laden der Website): Der Katalog steht im Browser und am Server gleich,
// jedes Stück hat sein Bild, jedes Paket seinen Artikel und sein Laden-Bild.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEKO_PAKETE, PAKET_DEKO, PAKET_LICHT } from "../../GardenGame/ui/dekoPakete.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/garden/core/dekoPakete.js");
const { DEKO_KATALOG, dekoInfo } = require("../../../../../Backend/garden/core/deko.js");
const { gueltigeArtikel } = require("../../../../../Backend/laden/katalog.js");
const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../public");

test("Deko-Pakete: Browser und Server führen denselben Katalog", () => {
  assert.deepEqual(DEKO_PAKETE, server.DEKO_PAKETE);
  assert.deepEqual(PAKET_LICHT, server.PAKET_LICHT);
  assert.deepEqual(PAKET_DEKO, server.PAKET_DEKO);
});

test("Deko-Pakete: IDs eindeutig, jedes Stück hat Bild, Preis und Größe und gehört zu einem Paket", () => {
  assert.equal(new Set(DEKO_KATALOG.map((d) => d.id)).size, DEKO_KATALOG.length, "keine ID doppelt, auch nicht mit der übrigen Deko");
  const pakete = new Set(DEKO_PAKETE.map((p) => p.id));
  for (const d of PAKET_DEKO) {
    assert.ok(pakete.has(d.paket), d.id);
    assert.equal(d.kategorie, "pakete", d.id);
    assert.ok(d.name && d.price > 0 && [1, 2].includes(d.width) && [1, 2].includes(d.height), d.id);
    assert.ok(fs.existsSync(path.join(PUBLIC, d.image)), `Bild fehlt: ${d.image}`);
    assert.equal(dekoInfo(d.id)?.id, d.id, `${d.id} steht im Katalog des Servers`);
  }
  for (const p of DEKO_PAKETE) assert.ok(PAKET_DEKO.filter((d) => d.paket === p.id).length >= 20, `${p.id}: mindestens 20 Stücke`);
});

test("Deko-Pakete: jedes Paket ist ein Artikel der Farm im Laden, mit Bild", () => {
  const artikel = new Map(gueltigeArtikel().map((a) => [a.id, a]));
  for (const p of DEKO_PAKETE) {
    const a = artikel.get(p.laden);
    assert.ok(a, `${p.laden} fehlt im Katalog des Ladens`);
    assert.equal(a.spiel, "garden");
    assert.equal(a.preisCent, 399);
    assert.ok(fs.existsSync(path.join(PUBLIC, a.bild)), `Laden-Bild fehlt: ${a.bild}`);
  }
});
