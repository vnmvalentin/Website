// Spaßraum-Spiele (Runde 38): Maße wie im Server (Backend/partykeller keller.js DARTS/GREIFER/KICKER, darts.js,
// greifer.js, kicker.js — dort gleich halten), alles steht in der Halle und auf begehbarem Boden, und der Greifer spielt
// seinen Ablauf ohne Sprünge ab.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FLAECHEN, SPASS, begehbar, zoneBei } from "../aussen.js";
import { BULLE } from "../bulle.js";
import { DARTS, DARTS_SCHEIBE, GREIFER, GREIFER_FELD, GREIFER_KLAPPE, GREIF_ABLAUF, GREIF_HOCH, GREIF_ZEIT_MS, KICKER, KICKER_STANGEN, KICKER_TISCH, KICKER_WEG, PLUESCH_ORTE, ZAHLEN, dartsLinieBei, dartsWackeln, greiferLage, kickerFiguren } from "../spassSpiele.js";
import { DING, GEWINN, nichtWaehlbar, nurVip, ohneOrtsDing, sauberTeile, TEILE } from "../teile.js";

test("Maße wie im Server", () => {
  assert.deepEqual(DARTS.map((d) => d.steh), [{ x: -34.2, z: -9.6 }, { x: -34.2, z: -5.6 }], "keller.js DARTS");
  assert.deepEqual(GREIFER.steh, { x: -36.95, z: -11.25 }, "keller.js GREIFER");
  assert.deepEqual({ x: KICKER.x, z: KICKER.z, steh: KICKER.steh, nah: KICKER.nah }, { x: -24.6, z: -10.0, steh: 2.1, nah: 3.8 }, "keller.js KICKER");
  assert.deepEqual(DARTS_SCHEIBE, { r: 0.42, doppel: [0.3024, 0.3276], dreifach: [0.1848, 0.21], bull: 0.0336, auge: 0.0168 }, "darts.js SCHEIBE");
  assert.deepEqual(ZAHLEN.slice(0, 4), [20, 1, 18, 4]);
  assert.deepEqual(GREIF_ABLAUF, { runter: 1400, zu: 2000, hoch: 3400, rutscht: 2900, fahrt: 5000, auf: 5500, ende: 6200 }, "greifer.js ABLAUF");
  assert.equal(GREIF_ZEIT_MS, 25000);
  assert.deepEqual(GREIFER_FELD, { x0: -0.5, x1: 0.5, z0: -0.45, z1: 0.45 });
  assert.deepEqual(GREIFER_KLAPPE, { x: 0.38, z: 0.33 });
  assert.equal(PLUESCH_ORTE.length, 9);
  assert.deepEqual(KICKER_TISCH, { l: 2.4, b: 1.36, tor: 0.44, ball: 0.05, fuss: 0.032 }, "kicker.js TISCH");
  assert.deepEqual(KICKER_STANGEN.map((s) => [s.x, s.seite, s.n]), [[-1.05, 0, 1], [-0.75, 0, 2], [-0.45, 1, 3], [-0.15, 0, 5], [0.15, 1, 5], [0.45, 0, 3], [0.75, 1, 2], [1.05, 1, 1]]);
});

test("Alles steht in der Halle; Stehplätze sind begehbar und frei von Bulle und Nachbarn", () => {
  for (const p of [...DARTS.map((d) => d.steh), GREIFER.steh, { x: KICKER.x, z: KICKER.z - KICKER.steh }, { x: KICKER.x, z: KICKER.z + KICKER.steh }]) {
    assert.equal(zoneBei(p.x, p.z), "spass", JSON.stringify(p));
    assert.deepEqual(begehbar(p.x, p.z, FLAECHEN), { x: p.x, z: p.z }, `begehbar ${JSON.stringify(p)}`);
    assert.ok(Math.hypot(p.x - BULLE.x, p.z - BULLE.z) > BULLE.matte + 0.6, `nicht auf der Matte des Bullen ${JSON.stringify(p)}`);
  }
  assert.equal(dartsLinieBei(-34.2, -9.6), 0);
  assert.equal(dartsLinieBei(-30, -9.6), -1);
  // Greifautomat in der Ecke, Kicker samt Stehplätzen in der Halle
  assert.ok(GREIFER.x - GREIFER.breit / 2 > SPASS.x0 && GREIFER.z - GREIFER.tief / 2 > SPASS.z0);
  assert.ok(KICKER.z - KICKER.steh - 1.1 > SPASS.z0, "die Kamera hinter Seite 0 bleibt vor der Rückwand");
  assert.ok(KICKER.x + KICKER_TISCH.l / 2 + 0.3 < SPASS.x1 && KICKER.x - KICKER_TISCH.l / 2 - 0.3 > BULLE.x + BULLE.matte);
});

test("Kicker: jede Stange reicht über das Feld, keine Figur verlässt es", () => {
  KICKER_STANGEN.forEach((s, i) => {
    for (const c of [-1, 1]) for (const y of kickerFiguren(i, c)) assert.ok(Math.abs(y) <= KICKER_TISCH.b / 2 - KICKER_TISCH.fuss, `Stange ${i}: ${y}`);
    // zusammen decken die Figuren einer Stange die ganze Breite (der Torwart nur das Tor)
    const reicht = s.n === 1 ? KICKER_TISCH.tor / 2 : KICKER_TISCH.b / 2 - KICKER_TISCH.ball;
    const aussen = Math.max(...kickerFiguren(i, 1));
    assert.ok(aussen + KICKER_TISCH.fuss >= reicht - 0.02, `Stange ${i} reicht bis ${aussen.toFixed(2)}`);
    assert.ok(KICKER_WEG[i] > 0);
  });
});

test("Greifer: von oben hinunter, zu, hoch, zur Klappe, auf — stetig; ein Fang hängt bis zum Öffnen am Greifer", () => {
  const fang = { x: -0.2, z: -0.1, fang: true, rutscht: false };
  const a = greiferLage(fang, 0);
  assert.equal(a.y, GREIF_HOCH.oben);
  assert.equal(a.zu, 0);
  assert.equal(greiferLage(fang, GREIF_ABLAUF.runter + 10).y, GREIF_HOCH.tief);
  assert.equal(greiferLage(fang, GREIF_ABLAUF.zu).zu, 1);
  const ende = greiferLage(fang, GREIF_ABLAUF.ende - 1);
  assert.deepEqual([ende.x, ende.z], [GREIFER_KLAPPE.x, GREIFER_KLAPPE.z]);
  assert.equal(ende.zu, 0);
  assert.ok(greiferLage(fang, GREIF_ABLAUF.hoch).tier !== null, "hängt beim Hochziehen");
  assert.equal(greiferLage(fang, GREIF_ABLAUF.auf + 10).tier, null, "nach dem Öffnen fällt es");
  assert.ok(greiferLage(fang, GREIF_ABLAUF.auf + 300).fallend.klappe);
  const rutsch = { x: 0.1, z: 0, fang: false, rutscht: true };
  assert.ok(greiferLage(rutsch, GREIF_ABLAUF.rutscht - 50).tier !== null);
  assert.equal(greiferLage(rutsch, GREIF_ABLAUF.rutscht + 50).tier, null);
  assert.equal(greiferLage(rutsch, GREIF_ABLAUF.rutscht + 50).fallend.klappe, false);
  let alt = greiferLage(fang, 0);
  for (let ms = 10; ms < GREIF_ABLAUF.ende; ms += 10) {
    const l = greiferLage(fang, ms);
    assert.ok(Math.hypot(l.x - alt.x, l.z - alt.z, l.y - alt.y) < 0.03, `Sprung bei ${ms} ms`);
    alt = l;
  }
});

test("Darts: das Ziel wackelt nüchtern wenig, betrunken viel", () => {
  let n = 0;
  let b = 0;
  for (let t = 0; t < 20; t += 0.05) {
    const a = dartsWackeln(t, 0);
    const c = dartsWackeln(t, 5);
    n = Math.max(n, Math.hypot(a.u, a.v));
    b = Math.max(b, Math.hypot(c.u, c.v));
  }
  assert.ok(n < 0.015, `nüchtern ${n.toFixed(3)} m`);
  assert.ok(b > 0.05, `betrunken ${b.toFixed(3)} m`);
});

test("Kuscheltiere: für jeden (nicht nur mit Pass), nie zur Auswahl, nie gemerkt", () => {
  assert.deepEqual([...GEWINN], [DING.baer, DING.hase, DING.ente]);
  assert.equal(TEILE.ding.length, 17, "Backend keller.js TEILE.ding gleich halten (17 = Pistole, Runde 70)");
  for (const nr of GEWINN) {
    assert.equal(nurVip("ding", nr), false);
    assert.equal(nichtWaehlbar(nr), true);
    assert.equal(ohneOrtsDing(sauberTeile({ ding: nr })).ding, 0);
  }
  assert.equal(nurVip("ding", DING.peitsche), true, "die VIP-Stücke bleiben VIP");
});
