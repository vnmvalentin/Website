// Fotowand im Eingang (Runde 69, 3.12.2026): sieben Plätze, neuester Streifen links; die Wand hängt rechts neben der
// Tür zwischen den Plakaten (links hängt die Tafel fürs Verstecken). Server-Seite: Backend/partykeller/__tests__/fotowand.test.js.
// Ausführen: npm test -- Partykeller
import { test } from "node:test";
import assert from "node:assert/strict";
import { FOTOWAND, WAND_PX, WAND_STREIFEN, aufhaengen, wandName, wandPlatz } from "../fotowand.js";
import { STREIFEN, STREIFEN_H, UMKLEIDE } from "../fotobox.js";
import { TUER_EINGANG } from "../aussen.js";
import { VERSTECK } from "../verstecken.js";

test("Neuer Streifen links, die ältesten fallen heraus", () => {
  let liste = [];
  for (let i = 1; i <= 9; i += 1) liste = aufhaengen(liste, { name: `S${i}` });
  assert.deepEqual(liste.map((e) => e.name), ["S9", "S8", "S7", "S6", "S5", "S4", "S3"]);
  assert.equal(aufhaengen([], { name: "x" }).length, 1);
});

test("Plätze liegen im Bild, überlappen nicht und haben das Seitenverhältnis des Streifens", () => {
  assert.ok(Math.abs(WAND_PX.b / WAND_PX.h - FOTOWAND.breit / FOTOWAND.hoch) < 0.01);
  assert.ok(Math.abs(WAND_STREIFEN.b / WAND_STREIFEN.h - STREIFEN.b / STREIFEN_H) < 0.002);
  let rechtsVorher = -Infinity;
  for (let i = 0; i < FOTOWAND.plaetze; i += 1) {
    const p = wandPlatz(i);
    // (schief gehängt: um die Drehung breiter und höher)
    const halbB = (p.b * Math.cos(p.dreh) + p.h * Math.abs(Math.sin(p.dreh))) / 2;
    const halbH = (p.h * Math.cos(p.dreh) + p.b * Math.abs(Math.sin(p.dreh))) / 2;
    assert.ok(p.x - halbB > rechtsVorher + 20, `Platz ${i} stößt an den vorigen`);
    rechtsVorher = p.x + halbB;
    assert.ok(p.y - halbH > 10, `Platz ${i} oben`);
    // darunter steht noch der Name (28 px hoch, 42 px unter dem Streifen)
    assert.ok(p.y + p.h / 2 + 42 + 16 < WAND_PX.h, `Platz ${i} unten`);
  }
  assert.ok(rechtsVorher < WAND_PX.b - 10);
});

test("Wand rechts neben der Tür zwischen den Plakaten; nicht über der Tafel fürs Verstecken", () => {
  const links = FOTOWAND.x - FOTOWAND.breit / 2 - 0.05; // mit Rahmen
  const rechts = FOTOWAND.x + FOTOWAND.breit / 2 + 0.05;
  assert.ok(links > TUER_EINGANG.x1 + 0.3, "an der Tür");
  // Plakate (scene/saal.js): VIP bei x 5,6 und ein Konzertplakat bei x 11,0, je 1,5 m breit
  assert.ok(links > 5.6 + 0.75 + 0.2, "am VIP-Plakat");
  assert.ok(rechts < 11.0 - 0.75 - 0.2, "am Konzertplakat");
  // (Runde 69, Prüfstand: zuerst lag sie links der Tür genau auf der Tafel fürs Verstecken — gleiche Ebene)
  assert.ok(links > VERSTECK.tafel.x + 1.2 || rechts < VERSTECK.tafel.x - 1.2, "Tafel fürs Verstecken");
  assert.ok(links > UMKLEIDE.x + UMKLEIDE.breit / 2 || rechts < UMKLEIDE.x - UMKLEIDE.breit / 2, "Umkleide");
});

test("Namen unter dem Streifen: höchstens 20 Zeichen", () => {
  assert.equal(wandName("  Kurz "), "Kurz");
  assert.equal(wandName("x".repeat(25)), `${"x".repeat(19)}…`);
  assert.equal(wandName(null), "");
});
