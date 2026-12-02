// Runde 50 (28.11.2026): Namen nur noch vorn am Pult, Kamera-Knopf am Pult, Funkenwasserfall beim Vorhang.
// (scene/technik.js braucht ein Dokument — hier wird ihr Quelltext gelesen, wie in kamera.test.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KAMERAS } from "../kamera.js";

const quelle = fs.readFileSync(new URL("../scene/technik.js", import.meta.url), "utf8");
const zahl = (name) => Number(new RegExp(`const ${name} = ([0-9.]+);`).exec(quelle)[1]);
const funktion = (name) => {
  const ab = quelle.indexOf(`function ${name}(`);
  assert.ok(ab > 0, name);
  return quelle.slice(ab, quelle.indexOf("\n  }\n", ab));
};

test("Leinwand und LED-Wand nennen den DJ nicht mehr — er steht vorn am Pult", () => {
  const leinwand = funktion("schirmMalen");
  assert.ok(!/werZeile|titelZeile|djName/.test(leinwand), "die Leinwand malt obenTitel/obenZeile");
  assert.ok(!quelle.includes("am Pult: ${z.djName}"), "LED-Wand");
  assert.ok(!quelle.includes("${z.djName} legt gleich auf`, w / 2, 46"), "LED-Wand ohne Lied");
  // vorn am Pult steht er weiter
  assert.ok(funktion("pultMalen").includes("AM PULT"));
});

test("Kamera-Knopf am Pult: ein Schalter, je Einstellung eine Farbe; alle Knöpfe passen auf die 3,5 m lange Leiste", () => {
  const knoepfe = quelle.slice(quelle.indexOf("export const KNOEPFE = ["), quelle.indexOf("];", quelle.indexOf("export const KNOEPFE = [")));
  const ids = [...knoepfe.matchAll(/\{ id: "(\w+)"/g)].map((m) => m[1]);
  assert.ok(ids.includes("kamera"));
  assert.match(knoepfe, /\{ id: "kamera", name: "Kamera", farbe: "#[0-9a-f]{6}", kamera: true \}/);
  const erster = ids.findIndex((id) => !/effekt: true/.test(knoepfe.split("\n").find((l) => l.includes(`id: "${id}"`))));
  assert.ok(ids.indexOf("kamera") >= erster, "bei den Schaltern (rechts, eckig)");
  // Breite vom ersten bis zum letzten Knopf plus halber Sockel: höchstens die halbe Leiste je Seite
  const TEIL = zahl("TEIL");
  const LUECKE = zahl("LUECKE");
  const breite = (ids.length - 1) * TEIL + LUECKE;
  assert.ok(breite / 2 + 0.115 <= 1.75, `Knöpfe ${(breite + 0.23).toFixed(2)} m auf 3,5 m`);
  assert.ok(TEIL > 0.215, "Sockel (0,21 m) berühren sich nicht");
  const farben = /export const KAMERA_FARBEN = \{([^}]+)\}/.exec(quelle)[1];
  for (const [id] of KAMERAS) assert.match(farben, new RegExp(`\\b${id}: "#`), id);
});

test("Funkenvorhang: dazu eine Funkenleiste unter der Decke, und die Leinwand ist unterwegs die Quelle", () => {
  assert.match(quelle, /vorhang\.oben = hoehe - 0\.5;/);
  assert.match(quelle, /fxFahrt\.schirm = schirmAus > 0\.95 \? \{ y: DECK \+ schirmOk/);
  const effekte = fs.readFileSync(new URL("../scene/effekte.js", import.meta.url), "utf8");
  assert.match(effekte, /const quelle = fahrt \? fahrt\.schirm \|\| null : \{ y: vorhang\.oben/);
});
