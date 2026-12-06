// npm test -- Partykeller — Runde 45 (27.11.2026): Untergeschoss, Hau den Lukas, Hüpfburg, Tornado, Flut, Ufo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { KABINEN, KELLER_HINDERNISSE, OBEN, UG, EBENE, anKabinenTuer, begrenzeOben } from "../ebenen.js";
import { AUFZUG_HALTE, schachtRechteck, vorTuer, zuWelt } from "../aufzug.js";
import { LUKAS, hammerLage, HAMMER_STIEL, klotzHoehe, lukasKraft, lukasWelt } from "../lukas.js";
import { HUEPFBURG, HUEPFEN, aufPolster, huepfHoehe, huepfWaende } from "../huepfburg.js";
import { SPASS } from "../aussen.js";
import { TORNADO, tornadoBahn, tornadoStaerke } from "../tornado.js";
import { FLUT, FLUT_DAUER, SCHWIMMTIERE, flutPegel, tierLage } from "../flut.js";
import { UFO, gastLage, ufoLage, ufoZiel } from "../ufo.js";

const require = createRequire(import.meta.url);
const serverAussen = require("../../../../../Backend/partykeller/aussen.js");
const serverKeller = require("../../../../../Backend/partykeller/keller.js");

test("Untergeschoss: Kabinen und Flächen wie am Server; vier Kabinen nebeneinander, 10 cm vor dem Schacht", () => {
  assert.equal(KABINEN.length, 4);
  assert.deepEqual(KABINEN.map(({ x0, x1, z0, z1 }) => ({ x0, x1, z0, z1 })), serverAussen.KABINEN);
  assert.deepEqual(OBEN[4], serverAussen.OBEN[4]);
  assert.ok(UG.z0 - UG.wand >= 2.9 + 0.1 - 1e-9, "Rückwand vor dem Schacht der Tanzfläche (z 2,9)");
  const sortiert = [...KABINEN].sort((a, b) => a.x0 - b.x0);
  for (let i = 1; i < sortiert.length; i += 1) assert.ok(sortiert[i].x0 - sortiert[i - 1].x1 >= 0.3, "Trennwand");
  // jede Kabine erreichbar: Tür in der Kabine, Durchgang, Lobby
  for (const k of KABINEN) {
    for (const z of [9.0, 9.9, 10.8]) {
      const p = begrenzeOben(EBENE.keller, k.tuer, z);
      assert.ok(Math.abs(p.x - k.tuer) < 1e-9 && Math.abs(p.z - z) < 1e-9, `Kabine ${k.name} bei z ${z}`);
    }
  }
  // Lobby: in den Sitzecken steht man nicht, davor schon
  for (const h of KELLER_HINDERNISSE) {
    const p = begrenzeOben(EBENE.keller, (h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2);
    assert.ok(p.x <= h.x0 + 1e-9 || p.x >= h.x1 - 1e-9 || p.z <= h.z0 + 1e-9 || p.z >= h.z1 - 1e-9, "nicht in den Möbeln");
    // (Kabine 4 reicht seit 29.11.2026 bis x −5,8: die Bank an der Wand, auf die man springen kann — moebel.test.js)
    assert.ok(p.z <= UG.z1 - 0.5 + 1e-9 && p.x >= -5.8 - 1e-9, "und nicht in der Wand"); // (Lobby seit Runde 55 bis UG.z1 − 0,5)
  }
  assert.deepEqual(begrenzeOben(EBENE.keller, 17.4, 12.3), { x: 17.4, z: 12.3, ebene: EBENE.keller }, "vorn rechts ist die Lobby frei");
});

test("Runde 62: Der Aufzug öffnet in die freie Lobby — wer aussteigt, steht nicht an der Tür einer Kabine", () => {
  const h = AUFZUG_HALTE[4];
  // die Tür sitzt in der rechten Stirnwand (Schwelle einen Blob-Radius hinter dem Rand der Lobby), der Schacht dahinter
  assert.ok(Math.abs(h.x - 0.45 - OBEN[4][0].x1) < 1e-9 && h.x < UG.x1, "Schwelle einen Blob-Radius hinter der Lobby");
  const s = schachtRechteck(4);
  assert.ok(s.z0 > UG.flurZ + 3 && s.z1 < UG.z1 - 3, "Schacht frei zwischen Kabinenwand und Vorderwand");
  // aussteigen und drei Meter geradeaus, auch schräg: keine Kabinentür fährt auf, und man steht in der Lobby
  for (let weit = 0; weit <= 3; weit += 0.25) {
    for (const quer of [-1.2, 0, 1.2]) {
      const p = zuWelt(4, quer, -0.45 - weit);
      const q = begrenzeOben(EBENE.keller, p.x, p.z);
      assert.ok(Math.abs(q.x - p.x) < 1e-9 && Math.abs(q.z - p.z) < 1e-9, `frei bei ${p.x.toFixed(2)} / ${p.z.toFixed(2)}`);
      KABINEN.forEach((_, k) => assert.equal(anKabinenTuer(k, p.x, p.z), false, `Kabine ${k + 1} bleibt zu bei ${p.x.toFixed(2)} / ${p.z.toFixed(2)}`));
    }
  }
  // bis zum Bereich, in dem die nächste Kabinentür auffährt, sind es vom Ausstieg mindestens 2,5 m
  assert.ok(vorTuer(4, 0.45).z - (UG.flurZ + 2.0) >= 2.5);
  // vor der Tür von Kabine 1 fährt sie weiter auf
  assert.equal(anKabinenTuer(0, KABINEN[0].tuer, UG.flurZ + 1.5), true);
});

test("Hau den Lukas: Kraftmesser und Maße wie am Server; der Hammer trifft das Kissen", () => {
  for (const k of ["x", "z", "blick", "nah", "best", "pauseMs", "glocke"]) assert.equal(LUKAS[k], serverKeller.LUKAS[k], k);
  assert.deepEqual(LUKAS.steh, serverKeller.LUKAS.steh);
  for (let s = 0; s < 20; s += 1) for (let ms = 0; ms < 3000; ms += 37) assert.equal(lukasKraft(ms, s), serverKeller.lukasKraft(ms, s));
  // Kopf des Hammers beim Treffer: über dem Kissen (Mitte 0,64 m, 24 cm Halbmesser), 1,94 m vor dem Stehplatz
  const GROESSE = 1.25;
  const FUSS = 0.55;
  const h = hammerLage(1);
  const kopf = { x: (h.griff[0] + h.richtung[0] * HAMMER_STIEL) * GROESSE, y: FUSS + (h.griff[1] + h.richtung[1] * HAMMER_STIEL) * GROESSE, z: (h.griff[2] + h.richtung[2] * HAMMER_STIEL) * GROESSE };
  // (die Figur schaut nach LUKAS.blick: ihr +z zeigt nach (sin r, cos r), ihr +x nach (cos r, −sin r) — seit Runde 73
  // an der linken Wand, r = −π/2; vorher r = π)
  const r = LUKAS.blick;
  const wx = LUKAS.steh.x + kopf.x * Math.cos(r) + kopf.z * Math.sin(r);
  const wz = LUKAS.steh.z - kopf.x * Math.sin(r) + kopf.z * Math.cos(r);
  assert.ok(Math.abs(wx - LUKAS.x) < 0.2, `x ${wx}`);
  assert.ok(Math.abs(wz - LUKAS.z) < 0.2, `z ${wz}`);
  // der Stehplatz liegt im ungedrehten Bau 1,94 m vor der Schlagfläche
  const st = lukasWelt(-0.06, 1.94);
  assert.ok(Math.abs(st.x - LUKAS.steh.x) < 0.01 && Math.abs(st.z - LUKAS.steh.z) < 0.01, JSON.stringify(st));
  assert.ok(LUKAS.steh.z < SPASS.stufen - 0.4, "vor den Stufen zum Hof");
  // im Spaßraum, der Sockel (bis 0,925 m hinter der Schlagfläche) nicht in der Wand
  assert.ok(lukasWelt(0, -0.925).x > SPASS.x0 + 0.02, "Abstand zur Wand");
  // nicht in der Wurfbahn der zweiten Dartscheibe (z −5,6): Sockel bis 0,65 m seitlich
  assert.ok(Math.min(lukasWelt(0.65, 0).z, lukasWelt(-0.65, 0).z) > -5.6 + 1.2, "neben der Wurfbahn");
  assert.ok(kopf.y > 0.7 && kopf.y < 1.0, `Höhe ${kopf.y}`);
  // Klotz: steigt bis zur Kraft, fällt zurück
  assert.equal(klotzHoehe(0, 80).h, 0);
  assert.ok(Math.abs(klotzHoehe(0.7, 80).h - 0.8) < 1e-9);
  assert.equal(klotzHoehe(5, 80).fertig, true);
});

test("Hüpfburg: Polster nur innen, Wände mit Öffnung (seit Runde 46 im Hof: runde46.test.js)", () => {
  const H = HUEPFBURG;
  assert.equal(aufPolster((H.x0 + H.x1) / 2, (H.z0 + H.z1) / 2), true);
  assert.equal(aufPolster(H.x1 + 1, 0), false);
  const offen = (H.eingang.z0 + H.eingang.z1) / 2;
  assert.ok(!huepfWaende().some((r) => H.x1 + 0.2 > r.x0 && H.x1 + 0.2 < r.x1 && offen > r.z0 && offen < r.z1), "die Öffnung ist frei");
  // (seit Runde 71 sinkt man beim Landen ein: kurz unter der Oberfläche, höchstens so tief wie HUEPFEN.tief)
  for (let t = 0; t < 3; t += 0.05) assert.ok(huepfHoehe(t, 3) >= -HUEPFEN.tief[1] - 1e-9 && huepfHoehe(t, 3) <= HUEPFEN.basis + 1e-9);
});

test("Tornado: packt, dreht ohne Sprung, wirft hinaus und landet auf der Tanzfläche", () => {
  assert.equal(tornadoBahn(TORNADO.sog - 0.01, { x: 3, z: -1 }, 4), null, "vor dem Sog");
  assert.ok(tornadoStaerke(6) > 0.99 && tornadoStaerke(TORNADO.dauer) === 0);
  for (const [sx, sz, id] of [[3, -1, 4], [-5, 1.5, 9], [0.2, -6.5, 2]]) {
    let vor = null;
    for (let s = TORNADO.sog; s < TORNADO.landen; s += 1 / 60) {
      const b = tornadoBahn(s, { x: sx, z: sz }, id);
      if (vor) assert.ok(Math.hypot(b.x - vor.x, b.z - vor.z, b.h - vor.h) < 0.4, `Sprung bei ${s.toFixed(2)}`);
      assert.ok(b.h <= TORNADO.hoch + 1.8, "unter den Traversen (7,2 m)");
      vor = b;
    }
    // beim Sog dort, wo man stand
    const a = tornadoBahn(TORNADO.sog, { x: sx, z: sz }, id);
    assert.ok(Math.hypot(a.x - sx, a.z - sz) < 0.05 && a.h < 0.05);
    // gelandet auf der Tanzfläche (13 × 10,4 m um z −2,4), fast am Boden
    assert.ok(Math.abs(vor.x) < 6.5 && vor.z > -7.6 && vor.z < 2.8 && vor.h < 0.5, JSON.stringify(vor));
  }
});

test("Flut: steigt, bleibt, läuft ab; Schwimmtiere treiben herein und bleiben im Saal", () => {
  assert.equal(flutPegel(0), 0);
  assert.equal(flutPegel(FLUT.steigen + 5), FLUT.hoch);
  assert.equal(flutPegel(FLUT_DAUER + 1), 0);
  let vor = 0;
  for (let s = 0; s < FLUT_DAUER; s += 0.1) {
    const p = flutPegel(s);
    assert.ok(Math.abs(p - vor) < 0.05);
    vor = p;
  }
  SCHWIMMTIERE.forEach((_, i) => {
    for (let s = 0; s < FLUT_DAUER; s += 0.5) {
      const l = tierLage(s, i);
      if (l.sichtbar) assert.ok(Math.abs(l.x) < 19 && l.z < 13.4 && l.z > -13.4, `Tier ${i} bei ${s}`);
    }
  });
});

test("Ufo: holt den Gast über der Fläche ab, setzt ihn auf der Straße ab, kein Sprung", () => {
  const gast = { x: 2, y: 15, z: -3 };
  const ziel = ufoZiel(1_790_000_000_000);
  assert.ok(Math.abs(ziel.x) <= 10 && ziel.z > 14.9 && ziel.z < 20.5, "auf der Straße");
  let vor = ufoLage(0, gast, ziel);
  for (let s = 0; s <= UFO.ende; s += 1 / 30) {
    const l = ufoLage(s, gast, ziel);
    if (l.sichtbar && vor.sichtbar) assert.ok(Math.hypot(l.x - vor.x, l.y - vor.y, l.z - vor.z) < 10, `Sprung bei ${s.toFixed(2)}`);
    vor = l;
  }
  const oben = ufoLage(UFO.strahl + 1, gast, ziel);
  assert.ok(Math.abs(oben.x - gast.x) < 1e-6 && oben.y > gast.y + 9 && oben.strahl > 0.9);
  const absetzen = ufoLage(UFO.ab + 1, gast, ziel);
  assert.ok(Math.abs(absetzen.x - ziel.x) < 1e-6 && absetzen.strahl > 0.9);
  assert.equal(gastLage(1).art, "da");
  assert.equal(gastLage(UFO.oben - 0.01).art, "steigt");
  assert.equal(gastLage(15).art, "weg");
  assert.equal(gastLage(UFO.ab + 1).art, "sinkt");
  assert.equal(gastLage(UFO.ende).art, "fertig");
  assert.ok(gastLage(UFO.absetzen - 0.05).h < 0.3, "unten angekommen");
});
