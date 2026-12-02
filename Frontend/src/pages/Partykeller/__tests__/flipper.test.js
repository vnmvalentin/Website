// Flipper im Spaßraum (Runde 39): Abschuss, Klappen, Wiege, Pilze, Aus, drei Kugeln — und die Kugel bleibt im Gerät.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BUMPER, FLIPPER, KLAPPE, KUGELN, KUGEL_R, klappeSpitze, neuesSpiel, schritt } from "../flipper.js";

const lauf = (s, sek, ein = {}) => {
  const was = [];
  for (let t = 0; t < sek; t += 1 / 60) was.push(...schritt(s, 1 / 60, typeof ein === "function" ? ein(s) : ein));
  return was;
};

test("Stehplätze wie im Server (Backend keller.js FLIPPER.orte)", () => {
  assert.deepEqual(FLIPPER.orte, [{ x: -22.6, z: -6.4 }, { x: -22.6, z: -4.6 }, { x: -22.6, z: -2.8 }]);
});

test("Abschuss: kräftig gezogen kommt die Kugel oben um den Bogen ins Feld, zu schwach rollt sie zurück auf den Abzug", () => {
  const stark = neuesSpiel();
  lauf(stark, 0.8, { ziehen: true });
  assert.ok(stark.imLauf && stark.kraft > 0.6);
  assert.deepEqual(lauf(stark, 1 / 60), ["abschuss"]);
  let imFeld = false;
  for (let i = 0; i < 240; i += 1) {
    schritt(stark, 1 / 60, {});
    if (stark.kugel.u < 0.2 && stark.kugel.v > 0.3) imFeld = true;
  }
  assert.ok(imFeld, "im Feld");
  const schwach = neuesSpiel();
  lauf(schwach, 0.1, { ziehen: true });
  lauf(schwach, 4);
  assert.equal(schwach.imLauf, true, "wieder auf dem Abzug");
  assert.equal(schwach.nr, 1, "keine Kugel verloren");
});

test("Klappe: eine Kugel über der Mitte fliegt beim Schlag nach oben; auf der hochgehaltenen Klappe bleibt sie liegen", () => {
  const s = neuesSpiel();
  s.imLauf = false;
  s.inBahn = false;
  const p = KLAPPE.links;
  const sp = klappeSpitze(0, KLAPPE.ruhe);
  s.kugel = { u: p.u + (sp.u - p.u) * 0.55, v: p.v + (sp.v - p.v) * 0.55 + KUGEL_R + KLAPPE.dick + 0.002, vu: 0.2, vv: -0.2 };
  const was = lauf(s, 0.1, { links: true });
  assert.ok(was.includes("klappe"));
  assert.ok(s.kugel.vv > 1.5, `nach oben mit ${s.kugel.vv.toFixed(2)} m/s`);
  const w = neuesSpiel();
  w.imLauf = false;
  w.inBahn = false;
  w.kugel = { u: -0.11, v: 0.22, vu: 0, vv: 0 };
  lauf(w, 2, { links: true });
  assert.ok(w.kugel.v > 0.12 && Math.hypot(w.kugel.vu, w.kugel.vv) < 0.05, `Wiege: ${JSON.stringify(w.kugel)}`);
});

test("Pilze geben Punkte und stoßen ab; zwischen den Klappen hindurch ist die Kugel weg; nach drei Kugeln ist Schluss", () => {
  const s = neuesSpiel();
  s.imLauf = false;
  s.inBahn = false;
  const b = BUMPER[2];
  s.kugel = { u: b.u + 0.002, v: b.v + b.r + KUGEL_R + 0.03, vu: 0, vv: -0.5 };
  const was = lauf(s, 0.3);
  assert.ok(was.includes("bumper"));
  assert.ok(s.punkte >= 100);
  // ins Aus: mitten zwischen die ruhenden Klappen
  for (let k = 1; k <= KUGELN; k += 1) {
    s.imLauf = false;
    s.inBahn = false;
    s.kugel = { u: -0.0225, v: 0.12, vu: 0, vv: -0.3 };
    const w = lauf(s, 1);
    assert.ok(w.includes("verloren"), `Kugel ${k}`);
  }
  assert.equal(s.ende, true);
  assert.deepEqual(lauf(s, 1, { ziehen: true }), [], "danach geschieht nichts mehr");
});

test("Ein ganzes Spiel mit einem einfachen Spieler: die Kugel verlässt nie das Gerät, keine ungültigen Zahlen", () => {
  let z = 7;
  const zufall = () => ((z = (z * 16807) % 2147483647), z / 2147483647);
  for (let spiel = 0; spiel < 3; spiel += 1) {
    const s = neuesSpiel();
    let zug = 0;
    for (let t = 0; t < 240 && !s.ende; t += 1 / 60) {
      const k = s.kugel;
      const nah = k.v < 0.26 && k.vv < 0.3;
      schritt(s, 1 / 60, { links: nah && k.u < -0.0225 && zufall() > 0.3, rechts: nah && k.u >= -0.0225 && zufall() > 0.3, ziehen: s.imLauf && (zug += 1 / 60) < 0.8 });
      if (!s.imLauf) zug = 0;
      assert.ok(Number.isFinite(k.u) && Number.isFinite(k.v));
      assert.ok(Math.abs(k.u) < 0.33 && k.v < 1.24 && k.v > -0.1, `Kugel bei ${k.u.toFixed(3)}, ${k.v.toFixed(3)}`);
    }
    assert.ok(s.punkte > 0);
  }
});
