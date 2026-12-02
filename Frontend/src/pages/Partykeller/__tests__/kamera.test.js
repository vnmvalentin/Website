// npm test -- Partykeller — Kamera-Leinwand (kamera.js): welche Kamera läuft und dass ihre Fahrten nirgends anstoßen.
// Maße aus scene/technik.js (DJ_PLATZ, TANZFLAECHE, DECK, SCHIRM), scene/dach.js (LUKE) und ebenen.js (VIP_TANZ) —
// ändern sie sich, hier mitziehen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAMERAS, WECHSEL_S, kameraArt, kameraLage } from "../kamera.js";
import { VIP_TANZ } from "../ebenen.js";

const O = { dj: { x: 0, z: -11.5 }, mitte: { x: 0, z: -2.4 }, deck: 0.15 };
const LUKE = { x: 9.3, z0: -13.2, z1: 4.0 };
const LOCH = { x: 6.5, z0: -7.6, z1: 2.8 }; // Tanzfläche (Abfahrt: durch sie geht es nach unten)

test("Einstellungen wie am Server", () => {
  assert.deepEqual(KAMERAS.map(([k]) => k), ["auto", "dj", "menge", "drohne"]);
});

test("Fest gewählt: zeigt immer diese Kamera", () => {
  for (const k of ["dj", "menge", "drohne"]) {
    assert.equal(kameraArt(k, { sek: 5, fliegt: true, dropIn: 1 }), k);
    assert.equal(kameraArt(k, { sek: 500 }), k);
  }
});

test("Automatisch: abwechselnd DJ und Publikum, beim Fliegen die Drohne, beim Drop das Publikum", () => {
  assert.equal(kameraArt("auto", { sek: 0 }), "dj");
  assert.equal(kameraArt("auto", { sek: WECHSEL_S - 0.1 }), "dj");
  assert.equal(kameraArt("auto", { sek: WECHSEL_S + 0.1 }), "menge");
  assert.equal(kameraArt("auto", { sek: 2 * WECHSEL_S + 0.1 }), "dj");
  assert.equal(kameraArt("auto", { sek: 0, fliegt: true }), "drohne");
  assert.equal(kameraArt("auto", { sek: 0, dropIn: 3 }), "menge");
  assert.equal(kameraArt("auto", { sek: 0, dropIn: -1 }), "menge", "kurz nach dem Sprung noch");
  assert.equal(kameraArt("auto", { sek: 0, dropIn: 9 }), "dj", "der Drop ist noch weit");
  assert.equal(kameraArt(undefined, { sek: WECHSEL_S + 1 }), "menge", "älterer Server ohne Feld: wie automatisch");
});

test("DJ-Kamera: vor dem Pult (Vorderkante z −9,75) und über ihm (Oberkante 1,15 m), Blick auf den DJ", () => {
  for (let s = 0; s < 60; s += 0.7) {
    const l = kameraLage("dj", s, O);
    assert.ok(l.pos[2] > -9.75 + 0.6, `z ${l.pos[2]}`);
    assert.ok(l.pos[1] > O.deck + 1.15 + 0.5);
    assert.ok(l.pos[2] < -7.6, "nicht auf der Tanzfläche (dort stünde sie im Weg und vor den Köpfen)");
    assert.equal(l.ziel[2], O.dj.z);
  }
});

test("Publikumskamera: hinter dem DJ, vor der Leinwand der Bühne (z −12,6), über den Köpfen", () => {
  for (let s = 0; s < 60; s += 0.7) {
    const l = kameraLage("menge", s, O);
    assert.ok(l.pos[2] < O.dj.z && l.pos[2] > -12.6 + 0.3);
    assert.ok(l.pos[1] > O.deck + 2.6 + 0.5, "über dem Kopf des DJs (Figuren 2,6 m)");
  }
});

test("Drohne im Saal: unter Traversen und Kugel, vor der VIP-Fläche, innerhalb der Luke", () => {
  for (let s = 0; s < 80; s += 0.25) {
    const l = kameraLage("drohne", s, O);
    const [x, y, z] = l.pos;
    assert.ok(y < 7.2 - 0.5, `y ${y}`);
    assert.ok(z < VIP_TANZ.z0 - 0.3, `z ${z}`);
    assert.ok(Math.abs(x) < LUKE.x - 1 && z > LUKE.z0 + 1 && z < LUKE.z1, "steigt bei „Dach auf“ durch die offene Luke");
  }
});

test("Drohne bei „Dach auf“: innerhalb der Luke, bis die Fläche über dem Dach ist; ohne Sprünge", () => {
  let vor = null;
  // 40 s Steigflug auf 30 m, 60 Bilder je Sekunde
  for (let i = 0; i <= 2400; i += 1) {
    const sek = 1_700_000_000 + i / 60;
    const hoch = Math.min(30, (i / 2400) * 30);
    const l = kameraLage("drohne", sek, { ...O, hoch });
    const welt = [l.pos[0], l.pos[1] + hoch, l.pos[2]];
    if (welt[1] < 9.75 + 0.5) {
      // noch auf Höhe des Dachs (Oberkante 9,75 m): muss durch die Öffnung
      assert.ok(Math.abs(welt[0]) < LUKE.x - 0.5 && welt[2] > LUKE.z0 + 0.5 && welt[2] < LUKE.z1 - 0.1, `bei Höhe ${hoch.toFixed(1)}: ${welt.map((v) => v.toFixed(2))}`);
    }
    if (vor) assert.ok(Math.hypot(welt[0] - vor[0], welt[1] - vor[1], welt[2] - vor[2]) < 0.15, "kein Sprung zwischen zwei Bildern");
    vor = welt;
  }
});

test("Drohne über den Dächern: die Leinwand der Bühne steht nie zwischen ihr und der Tanzfläche", () => {
  // Leinwand (scene/technik.js SCHIRM, buehneHoch): in Koordinaten der Tanzfläche bei z −12,6, x ±4,2+Rahmen,
  // y von 1,65 + 2,9 bis 1,65 + 6,5 (Bühne 1,5 m über der Fläche, Deck 0,15)
  const S = { x: 4.3, z: -12.6, y0: 4.55, y1: 8.25 };
  for (let s = 0; s < 40; s += 0.1) {
    const l = kameraLage("drohne", s, { ...O, hoch: 15 });
    const [px, py, pz] = l.pos;
    const [zx, zy, zz] = l.ziel;
    if ((pz - S.z) * (zz - S.z) >= 0) continue; // die Linie kreuzt die Ebene der Leinwand nicht
    const t = (S.z - pz) / (zz - pz);
    const x = px + (zx - px) * t;
    const y = py + (zy - py) * t;
    assert.ok(Math.abs(x) > S.x || y > S.y1 + 0.2 || y < S.y0, `bei ${s.toFixed(1)} s: Blick durch die Leinwand (x ${x.toFixed(2)}, y ${y.toFixed(2)})`);
  }
});

test("Drohne bei der Abfahrt: durch das Loch im Boden, solange die Fläche im Saal steckt", () => {
  for (let i = 0; i <= 2400; i += 1) {
    const sek = i / 60;
    const hoch = -(i / 2400) * 40;
    const l = kameraLage("drohne", sek, { ...O, hoch, unten: true });
    const welt = [l.pos[0], l.pos[1] + hoch, l.pos[2]];
    if (welt[1] < 0.2 && welt[1] > -3) assert.ok(Math.abs(welt[0]) < LOCH.x - 0.3 && welt[2] > LOCH.z0 + 0.3 && welt[2] < LOCH.z1 - 0.3, `Abfahrt bei ${hoch.toFixed(1)}`);
  }
});

test("Kippboden und Achterbahn: Lage im richtigen Bezug", () => {
  const k = kameraLage("drohne", 3, { ...O, hoch: 2, kipp: true });
  assert.equal(k.posBezug, "welt");
  assert.ok(k.pos[1] > 7.5, "über der gehobenen Fläche");
  const b = kameraLage("drohne", 3, { ...O, bahn: true });
  assert.equal(b.posBezug, "flaeche");
  assert.ok(b.pos[2] > 2.8 + 5, "hinter der Tanzfläche (der Zug fährt mit der Bühne voran)");
});
