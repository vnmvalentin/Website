// npm test -- Partykeller — Fotobox (fotobox.js): Ablauf der vier Bilder, Lage, Ausschnitt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FOTO, FOTOBOX, FOTO_S, STREIFEN, STREIFEN_H, ausschnitt, bildPlatz, fotoStand, inFotobox } from "../fotobox.js";

test("Ablauf: erst der Vorlauf, dann vier Bilder im festen Abstand, danach ist Schluss", () => {
  assert.equal(fotoStand(-1), null);
  assert.equal(fotoStand(FOTO_S), null);
  assert.deepEqual(fotoStand(0), { nr: 0, zaehler: FOTO.vorlauf, blitz: false });
  assert.equal(fotoStand(FOTO.vorlauf - 0.01).nr, 0);
  for (let i = 0; i < FOTO.bilder; i += 1) {
    const s = fotoStand(FOTO.vorlauf + i * FOTO.abstand + 0.01);
    assert.equal(s.nr, i + 1, `Bild ${i + 1}`);
    assert.equal(s.blitz, true);
    assert.equal(fotoStand(FOTO.vorlauf + i * FOTO.abstand + FOTO.blitz + 0.05).blitz, false);
  }
  assert.equal(fotoStand(FOTO_S - 0.01).zaehler, null, "nach dem letzten Bild zählt nichts mehr");
});

test("Der Zähler läuft bis zum nächsten Bild herunter und wird nie negativ", () => {
  for (let sek = 0; sek < FOTO_S; sek += 0.05) {
    const s = fotoStand(sek);
    if (s.zaehler !== null) assert.ok(s.zaehler > 0 && s.zaehler <= FOTO.vorlauf, `bei ${sek.toFixed(2)}: ${s.zaehler}`);
  }
});

test("Kabine: der Stehplatz liegt darin, die Kamera davor", () => {
  assert.equal(inFotobox(FOTOBOX.steh.x, FOTOBOX.steh.z), true);
  assert.equal(inFotobox(FOTOBOX.kamera.x, FOTOBOX.kamera.z), false);
  assert.equal(inFotobox(FOTOBOX.x + FOTOBOX.breit, FOTOBOX.steh.z), false);
});

test("Streifen: die Bilder liegen untereinander und passen hinein", () => {
  const letztes = bildPlatz(FOTO.bilder - 1);
  assert.ok(letztes.y + STREIFEN.bildH + STREIFEN.fuss <= STREIFEN_H);
  assert.ok(bildPlatz(1).y - bildPlatz(0).y >= STREIFEN.bildH);
  assert.ok(STREIFEN.rand * 2 + STREIFEN.bildB <= STREIFEN.b);
});

test("Ausschnitt: aus Breitbild und Hochformat wird 4:3 aus der Mitte", () => {
  const a = ausschnitt(1600, 900);
  assert.ok(Math.abs(a.b / a.h - 4 / 3) < 1e-9 && a.h === 900 && Math.abs(a.x - 200) < 1e-9);
  const b = ausschnitt(400, 800);
  assert.ok(Math.abs(b.b / b.h - 4 / 3) < 1e-9 && b.b === 400 && Math.abs(b.y - 250) < 1e-9);
});
