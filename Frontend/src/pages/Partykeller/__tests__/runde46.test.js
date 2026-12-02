// npm test -- Partykeller — Runde 46 (28.11.2026): Hof größer mit der Hüpfburg, Bierpong mit Zügen, Airhockey mit
// Schlägen aus dem Browser (dieselbe Physik wie am Server), Ziele nur im eigenen Raum.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FLAECHEN, HOF, POOL, TUER_HOF, begehbar, zoneBei } from "../aussen.js";
import { HUEPFBURG, aufPolster, huepfWaende } from "../huepfburg.js";
import { RUTSCHE_TURM } from "../rutsche.js";
import { standNeuer, zugVon } from "../bierpong.js";
import * as H from "../hockey.js";
import { erreichbar, raumBei, raeumeBei, TUEREN } from "../raeume.js";
import { EBENE, VIP_RAEUME, vipTuerZ } from "../ebenen.js";

const require = createRequire(import.meta.url);
const BA = require("../../../../../Backend/partykeller/aussen.js");
const BH = require("../../../../../Backend/partykeller/airhockey.js");

test("Hof: reicht bis vor die Fahrbahn; Browser und Server kennen dieselben Flächen und Zonen", () => {
  assert.equal(HOF.z1, 20.4);
  assert.deepEqual(BA.FLAECHEN, FLAECHEN);
  for (const [x, z] of [[-30, 18], [-21.5, 15], [-20.5, 19.5], [-25, 2], [0, 16], [-10, 5], [-30, 8]]) assert.equal(BA.zoneBei(x, z), zoneBei(x, z), `${x}|${z}`);
  assert.equal(zoneBei(-30, 18), "hof", "der neue vordere Teil ist Hof, nicht Straße");
  assert.equal(zoneBei(-10, 18), "strasse");
  // begehbar: vorn im Hof bleibt man stehen, wo man ist
  assert.deepEqual(begehbar(-35, 19.5), { x: -35, z: 19.5 });
  assert.equal(begehbar(-21.0, 17).x, -21.15, "nicht in die Mauer zum Gehweg");
});

test("Hüpfburg: steht im vorderen Hof — nicht im Pool, nicht an der Rutsche, nicht in der Mauer; Öffnung zur Hoftür", () => {
  const Hb = HUEPFBURG;
  const w = Hb.wand + 0.46; // Wand und Turm an den Ecken
  assert.ok(Hb.x0 - w > HOF.x0 + 0.3 && Hb.z1 + w < HOF.z1 - 0.2, "innerhalb der Hofmauern");
  assert.ok(Hb.z0 - w > POOL.z1 + 0.4 + 0.6, "vor dem Beckenrand mit Platz zum Gehen");
  assert.ok(Hb.z0 - w > RUTSCHE_TURM.z + RUTSCHE_TURM.r, "nicht unter dem Turm der Rutsche");
  assert.ok(Hb.x1 + Hb.wand + 0.6 < TUER_HOF.x - 1, "die Stufe vor der Öffnung liegt im Hof");
  assert.equal(zoneBei((Hb.x0 + Hb.x1) / 2, (Hb.z0 + Hb.z1) / 2), "hof");
  assert.equal(aufPolster(-39, 16.8), true);
  // man kommt hinein: vor der Öffnung ist begehbare Fläche und keine Wand
  const vor = { x: Hb.x1 + Hb.wand + 0.5, z: (Hb.eingang.z0 + Hb.eingang.z1) / 2 };
  assert.deepEqual(begehbar(vor.x, vor.z), vor);
  assert.ok(!huepfWaende().some((r) => vor.x > r.x0 && vor.x < r.x1 && vor.z > r.z0 && vor.z < r.z1));
});

test("Räume: Ziele nur im eigenen Raum; in einer Tür zählen beide", () => {
  const saal = { x: -5, z: 5, ebene: EBENE.saal };
  assert.equal(raumBei(-5, 5), "saal");
  assert.equal(raumBei(-30, 18), "hof");
  assert.equal(raumBei(-30, 0), "spass");
  assert.equal(raumBei(0, 17), "strasse");
  assert.equal(raumBei(23, 10), "klo");
  assert.equal(erreichbar(saal, { x: 6, z: 9.8 }), true, "Airhockey im Saal");
  assert.equal(erreichbar(saal, { x: -30, z: -5 }), false, "nichts im Spaßraum durch die Fensterfront");
  assert.equal(erreichbar(saal, { x: 23, z: 12 }), false, "nichts im Klo durch die Wand");
  assert.equal(erreichbar({ x: -30, z: 18, ebene: 0 }, { x: -5.6, z: 9.6 }), false, "vom Hof nicht an den Bierpong-Tisch");
  assert.equal(erreichbar({ x: 3, z: 17, ebene: 0 }, { x: 0.5, z: 12 }), false, "von der Straße nichts im Saal");
  // in der Tür: beide Räume
  for (const t of TUEREN) {
    const r = raeumeBei(t.x, t.z);
    assert.ok(r.has(t.a) && r.has(t.b), `${t.a}/${t.b}`);
  }
  assert.equal(erreichbar({ x: -19.6, z: 9.05, ebene: 0 }, { x: -22.4, z: 11.6 }), true, "aus der Hoftür an den Aschenbecher");
  // Empore: die VIP-Zimmer sind eigene Räume
  const rot = VIP_RAEUME.raeume[0];
  const auto = VIP_RAEUME.raeume[1];
  assert.equal(erreichbar({ x: -24, z: (rot.z0 + rot.z1) / 2, ebene: EBENE.empore }, { x: -25.8, z: -3.4 }), false, "aus dem roten Zimmer nicht an die Automaten");
  assert.equal(erreichbar({ x: -20.1, z: vipTuerZ(auto), ebene: EBENE.empore }, { x: -25.8, z: -3.4 }), true, "aus der Tür schon");
  // fehlt der Ort des Ziels, gibt es nichts zu prüfen
  assert.equal(erreichbar(saal, null), true);
});

test("Bierpong: ältere Stände werden ignoriert; wer dran ist", () => {
  const a = { seit: 1000, nr: 3, b: [], sg: null, dran: 1 };
  assert.equal(standNeuer(a, null), true);
  assert.equal(standNeuer({ seit: 1000, nr: 2 }, a), false, "älterer Wurf");
  assert.equal(standNeuer({ seit: 1000, nr: 3 }, a), true, "derselbe Stand (Vollbild) schadet nicht");
  assert.equal(standNeuer({ seit: 2000, nr: 0 }, a), true, "neues Spiel");
  assert.equal(standNeuer({ seit: 500, nr: 9 }, a), false, "altes Spiel");
  assert.equal(zugVon(a, 1, [true, true]), "ich");
  assert.equal(zugVon(a, 0, [true, true]), "andere");
  assert.equal(zugVon(a, 0, [true, false]), "ich", "am anderen Ende steht niemand");
  assert.equal(zugVon({ ...a, sg: 0 }, 0, [true, true]), "aus");
  assert.equal(zugVon({ ...a, dran: null }, 0, [true, true]), "ich");
});

test("Airhockey: Browser und Server rechnen den Puck gleich (Konstanten, Lauf, Schlag)", () => {
  for (const k of ["PUCK_MAX", "SCHLAEGER_MAX", "PRALL", "SCHLAG", "REIBUNG"]) assert.equal(H[k], BH[k], k);
  assert.deepEqual(H.TISCH, BH.TISCH);
  // dieselbe Folge von Läufen und Schlägen aus festen Zahlen
  let s = 7;
  const zufall = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let fall = 0; fall < 40; fall += 1) {
    const start = { x: (zufall() - 0.5) * 3, y: (zufall() - 0.5) * 1.6, vx: (zufall() - 0.5) * 20, vy: (zufall() - 0.5) * 20 };
    const a = { ...start };
    const b = { ...start };
    const sa = { x: (zufall() - 0.5) * 3, y: (zufall() - 0.5) * 1.5 };
    const sb = { ...sa };
    const sv = { x: (zufall() - 0.5) * 18, y: (zufall() - 0.5) * 18 };
    for (let i = 0; i < 120; i += 1) {
      assert.equal(H.puckLauf(a, 1 / 240), BH.puckLauf(b, 1 / 240));
      assert.equal(H.schlage(a, sa, sv), BH.schlage(b, sb, sv));
    }
    for (const k of ["x", "y", "vx", "vy"]) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, `Fall ${fall}: ${k}`);
    assert.ok(Math.abs(sa.x - sb.x) < 1e-12 && Math.abs(sa.y - sb.y) < 1e-12);
    // in der Pause: der Schläger weicht dem liegenden Puck gleich aus
    const wa = { x: a.x + 0.05, y: a.y - 0.03 };
    const wb = { ...wa };
    H.weiche(wa, a);
    BH.weiche(wb, b);
    assert.ok(Math.abs(wa.x - wb.x) < 1e-12 && Math.abs(wa.y - wb.y) < 1e-12, `Fall ${fall}: weiche`);
  }
});

test("Airhockey: der Browser stößt den Puck mit dem eigenen Schläger und nie durch ihn hindurch", () => {
  const R = H.TISCH.puck + H.TISCH.schlaeger;
  // Schläger und Puck fliegen mit vollem Tempo aufeinander zu (wie der Browser rechnet: Teilschritte von 4 ms)
  const p = { x: -0.2, y: 0.03, vx: -H.PUCK_MAX, vy: 0 };
  const s = { x: -1.2, y: 0 };
  const sv = { x: H.SCHLAEGER_MAX, y: 0 };
  let schlag = false;
  for (let i = 0; i < 60; i += 1) {
    s.x = Math.min(-H.TISCH.schlaeger, s.x + sv.x * 0.004);
    H.puckLauf(p, 0.004);
    if (H.schlage(p, s, sv)) schlag = true;
    assert.ok(p.x >= s.x - 1e-9 || Math.hypot(p.x - s.x, p.y - s.y) >= R - 1e-9, `Schritt ${i}: der Puck liegt nicht hinter dem Schläger`);
  }
  assert.ok(schlag);
  assert.ok(p.vx > 0, "zurückgeschlagen");
  // eingeklemmt an der Bande: der Schläger weicht, der Puck bleibt auf dem Tisch
  const q = { x: -0.8, y: H.TISCH.b - H.TISCH.puck, vx: 0, vy: 0 };
  const t = { x: -0.8, y: H.TISCH.b - H.TISCH.puck - 0.1 };
  H.schlage(q, t, { x: 0, y: 3 });
  assert.ok(q.y <= H.TISCH.b - H.TISCH.puck + 1e-9 && Math.hypot(q.x - t.x, q.y - t.y) >= R - 1e-9);
  // vorausrechnen bis ins Tor: liegt dann still
  const r = { x: 1.2, y: 0, vx: 8, vy: 0 };
  assert.equal(H.puckVoraus(r, 0.3), "tor0");
  assert.deepEqual([r.vx, r.vy], [0, 0]);
});
