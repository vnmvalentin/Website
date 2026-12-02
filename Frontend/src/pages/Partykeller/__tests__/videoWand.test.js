// npm test -- Partykeller — Video an der Leinwand (videoWand.js): die Verzerrung legt die Ecken des Players genau auf
// die Ecken der Leinwand im Bild.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYER, abbild, verzerrung } from "../videoWand.js";

const nah = (a, b) => Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;

test("Gerade von vorn: nur Verschieben und Strecken", () => {
  const ecken = [{ x: 100, y: 50 }, { x: 420, y: 50 }, { x: 420, y: 230 }, { x: 100, y: 230 }];
  assert.match(verzerrung(ecken), /^matrix3d\(/);
  assert.ok(nah(abbild(ecken, 0, 0), ecken[0]));
  assert.ok(nah(abbild(ecken, PLAYER.b, PLAYER.h), ecken[2]));
  assert.ok(nah(abbild(ecken, PLAYER.b / 2, PLAYER.h / 2), { x: 260, y: 140 }), "die Mitte bleibt die Mitte");
});

test("Schräg gesehen: alle vier Ecken landen auf ihren Punkten", () => {
  // eine Leinwand, auf die man von links schaut: die rechte Kante ist weiter weg und kürzer
  const ecken = [{ x: 220, y: 90 }, { x: 610, y: 150 }, { x: 600, y: 330 }, { x: 230, y: 420 }];
  const quelle = [[0, 0], [PLAYER.b, 0], [PLAYER.b, PLAYER.h], [0, PLAYER.h]];
  quelle.forEach(([x, y], i) => assert.ok(nah(abbild(ecken, x, y), ecken[i]), `Ecke ${i}`));
  // die Mitte des Players liegt auf dem Schnittpunkt der Diagonalen (nicht auf dem Mittel der Ecken)
  const m = abbild(ecken, PLAYER.b / 2, PLAYER.h / 2);
  const kreuz = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  assert.ok(Math.abs(kreuz(ecken[0], ecken[2], m)) < 1 && Math.abs(kreuz(ecken[1], ecken[3], m)) < 1);
});

test("Kein Viereck: keine Verzerrung", () => {
  assert.equal(verzerrung(null), null);
  assert.equal(verzerrung([{ x: 0, y: 0 }, { x: 1, y: 1 }]), null);
  const linie = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 30, y: 0 }];
  assert.equal(verzerrung(linie), null, "alle Ecken auf einer Linie");
});
