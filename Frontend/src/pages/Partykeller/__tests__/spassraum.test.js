// Spaßraum (Runde 37): Halle unter den VIP-Räumen, Boden tiefer mit Stufen, Tür im Hof; mechanischer Bulle wie im
// Server, und er ist schaffbar, aber nicht ohne Gegenhalten.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FLAECHEN, HOF, SPASS, begehbar, spassTief, zoneBei } from "../aussen.js";
import { poolTief, VIP_RAEUME } from "../ebenen.js";
import { BULLE, abgeworfen, abwurfRichtung, bulleLage, gleichgewicht } from "../bulle.js";

test("Halle: unter den VIP-Räumen, Boden 1,1 m tiefer, vorn Stufen; Tür zum Hof begehbar", () => {
  assert.ok(SPASS.x1 <= -20.3 && SPASS.x0 < VIP_RAEUME.x0, "reicht unter den ganzen Anbau");
  assert.equal(spassTief(-30, -8), -SPASS.tief);
  assert.equal(spassTief(-30, SPASS.z1 + 0.2), 0, "oben an den Stufen");
  const mitte = spassTief(-30, (SPASS.stufen + SPASS.z1) / 2);
  assert.ok(mitte < 0 && mitte > -SPASS.tief);
  assert.equal(poolTief(0, -30, -8), -SPASS.tief, "die Höhenrechnung der Szene kennt die Halle");
  assert.equal(poolTief(2, -30, -8), 0, "die VIP-Räume darüber nicht");
  assert.equal(zoneBei(-30, -8), "spass");
  assert.equal(zoneBei(-30, 8), "hof");
  // vom Hof durch die Tür hinunter zum Bullen: jede Stelle des Wegs ist begehbar
  for (let z = 8; z > BULLE.z + 3; z -= 0.25) {
    const p = begehbar(-30.5, z, FLAECHEN);
    assert.ok(Math.abs(p.x + 30.5) < 1e-9 && Math.abs(p.z - z) < 1e-9, `Weg bei z ${z}`);
  }
  // neben der Tür kommt man nicht durch die Mauer
  const p = begehbar(-34, 3.25, FLAECHEN);
  assert.ok(p.z > 3.8 || p.z < 2.5, JSON.stringify(p));
  assert.ok(HOF.x0 <= SPASS.x0 - 9, "der Hof reicht weiter nach hinten als die Halle");
});

test("Bulle: Maße wie im Server, steht in der Halle, Matte begehbar", () => {
  assert.deepEqual({ x: BULLE.x, z: BULLE.z, matte: BULLE.matte, nah: BULLE.nah }, { x: -29.5, z: -7.5, matte: 2.6, nah: 3.4 }, "Backend keller.js BULLE gleich halten");
  assert.ok(BULLE.x - BULLE.matte > SPASS.x0 + 1 && BULLE.x + BULLE.matte < SPASS.x1 - 1 && BULLE.z - BULLE.matte > SPASS.z0 + 1);
  for (const r of [0, 1.5, 3, 4.5]) {
    const x = BULLE.x + Math.sin(r) * (BULLE.matte - 0.4);
    const z = BULLE.z + Math.cos(r) * (BULLE.matte - 0.4);
    assert.deepEqual(begehbar(x, z, FLAECHEN), { x, z }, "wer abfliegt, landet auf der Matte");
  }
});

test("Bulle: ohne Gegenhalten fliegt man bald ab, mit gutem Gegenhalten deutlich später — gleich für alle", () => {
  assert.deepEqual(bulleLage(7.3, 42), bulleLage(7.3, 42), "dieselbe Bewegung für alle");
  // (Spieler reagieren wie Menschen: auf den Stand von vor 0,15 s; der Punkt geht in die Richtung der Taste)
  const ritt = (spieler, seed) => {
    let g = { x: 0, y: 0 };
    const vorher = [];
    for (let t = 0; t < 120; t += 1 / 60) {
      const l = bulleLage(t, seed);
      vorher.push(g);
      g = gleichgewicht(g, l, spieler(vorher[Math.max(0, vorher.length - 9)]), 1 / 60);
      if (abgeworfen(g)) return t;
    }
    return 120;
  };
  const gegen = (v, ab) => (Math.abs(v) > ab ? -Math.sign(v) : 0);
  for (let seed = 1; seed <= 6; seed += 1) {
    const nichts = ritt(() => ({ x: 0, y: 0 }), seed);
    const nurSeite = ritt((g) => ({ x: gegen(g.x, 0.12), y: 0 }), seed);
    const gut = ritt((g) => ({ x: gegen(g.x, 0.12), y: gegen(g.y, 0.12) }), seed);
    assert.ok(nichts < 12, `ohne Gegenhalten ${nichts.toFixed(1)} s`);
    assert.ok(gut > nichts + 8 && gut < 120, `gut ${gut.toFixed(1)} s gegen ${nichts.toFixed(1)} s`);
    // (nur zur Seite gegenhalten reicht nicht mehr: er wirft auch nach vorn und hinten)
    assert.ok(gut > nurSeite + 5, `gut ${gut.toFixed(1)} s, nur zur Seite ${nurSeite.toFixed(1)} s`);
  }
});

test("Bulle: kippt in alle Richtungen, dreht sich, sackt ab — und bewegt sich dabei stetig", () => {
  const arten = new Set();
  let vorn = 0;
  let hinten = 0;
  let links = 0;
  let rechts = 0;
  let alt = bulleLage(0, 3);
  for (let t = 0.01; t < 60; t += 0.01) {
    const l = bulleLage(t, 3);
    arten.add(l.art);
    vorn = Math.min(vorn, l.nick);
    hinten = Math.max(hinten, l.nick);
    links = Math.min(links, l.kipp);
    rechts = Math.max(rechts, l.kipp);
    // kein Sprung zwischen zwei Bildern (auch nicht am Wechsel zweier Figuren)
    for (const k of ["kipp", "nick", "dreh", "hub"]) assert.ok(Math.abs(l[k] - alt[k]) < 0.12, `${k} springt bei ${t.toFixed(2)} s: ${alt[k]} → ${l[k]}`);
    alt = l;
  }
  assert.deepEqual([...arten].sort(), ["bock", "dreh", "sack", "seite", "steig", "taumel"]);
  assert.ok(vorn < -0.4 && hinten > 0.4, `Kopf runter ${vorn.toFixed(2)}, hoch ${hinten.toFixed(2)}`);
  assert.ok(links < -0.35 && rechts > 0.35, `zur Seite ${links.toFixed(2)} / ${rechts.toFixed(2)}`);
});

test("Bulle: man fliegt in die Richtung, in die man kippt (wie der Server den Ort setzt)", () => {
  const lage = { dreh: 0 };
  const ort = (g) => {
    const r = abwurfRichtung(g, lage);
    return [Math.round(Math.sin(r) * 100) / 100 + 0, Math.round(Math.cos(r) * 100) / 100 + 0]; // (+ 0: aus −0 wird 0)
  };
  assert.deepEqual(ort({ x: 0, y: 1 }), [0, 1], "nach vorn: über den Kopf (+z)");
  assert.deepEqual(ort({ x: 1, y: 0 }), [-1, 0], "nach rechts: seine rechte Seite ist −x");
  assert.deepEqual(ort({ x: 0, y: -1 }), [0, -1], "nach hinten");
  // dreht er sich um eine halbe Drehung, dreht sich die Richtung mit
  const r = abwurfRichtung({ x: 0, y: 1 }, { dreh: Math.PI });
  assert.ok(Math.abs(Math.cos(r) + 1) < 1e-9);
});
