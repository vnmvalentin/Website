// npm test -- Partykeller — Runde 69 (3.12.2026): das Bällebad im Hof (../baellebad.js). Steht für alle offen im
// vorderen Hof, hat Abstand zu Pool, Hüpfburg, Rutsche und Achterbahn, und man steckt darin bis zum Hals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGE_FIGUR, BAD_AUSSEN, BAELLEBAD, aufBadRand, badPlatz, badSoll, ballAusweichen, imBaellebad } from "../baellebad.js";
import { FLAECHEN, POOL, begehbar, zoneBei } from "../aussen.js";
import { HUEPFBURG } from "../huepfburg.js";
import { RUTSCHE_TURM } from "../rutsche.js";
import { stuetzen, zugKreuzt } from "../achterbahn.js";

const B = BAELLEBAD;
const ecken = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]];
const ueberlappt = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

test("Platz: ganz im vorderen Hof (für alle, nicht im Spaßraum), begehbar, nicht in Pool oder Hüpfburg", () => {
  const vorn = FLAECHEN.find((f) => f.name === "hofVorn");
  for (const [x, z] of ecken(BAD_AUSSEN)) {
    assert.equal(zoneBei(x, z), "hof", `${x}|${z}`);
    assert.ok(x >= vorn.x0 && x <= vorn.x1 && z >= vorn.z0 && z <= vorn.z1, `Ecke ${x}|${z} im vorderen Hof`);
    // begehbar: man kommt mit dem Blob überall an den Rand heran (nichts schiebt einen weg)
    const innen = { x: x + Math.sign(-24 - x) * 0.3, z: z + Math.sign(16 - z) * 0.3 };
    assert.deepEqual(begehbar(innen.x, innen.z), innen);
  }
  assert.ok(!ueberlappt(BAD_AUSSEN, POOL));
  assert.ok(BAD_AUSSEN.z0 - POOL.z1 >= 1.5, "zwischen Pool und Bad bleibt ein Gang");
  assert.ok(BAD_AUSSEN.x0 - HUEPFBURG.x1 >= 6, "vor dem Eingang der Hüpfburg bleibt Platz");
  const dx = Math.max(BAD_AUSSEN.x0 - RUTSCHE_TURM.x, 0, RUTSCHE_TURM.x - BAD_AUSSEN.x1);
  const dz = Math.max(BAD_AUSSEN.z0 - RUTSCHE_TURM.z, 0, RUTSCHE_TURM.z - BAD_AUSSEN.z1);
  assert.ok(Math.hypot(dx, dz) > RUTSCHE_TURM.r + 2, "weit weg vom Turm der Rutsche");
});

test("Platz: keine Stütze der Achterbahn in der Nähe, der Zug fährt nicht hindurch", () => {
  const nah = stuetzen().filter((s) => s.a[0] > BAD_AUSSEN.x0 - 2 && s.a[0] < BAD_AUSSEN.x1 + 2 && s.a[2] > BAD_AUSSEN.z0 - 2 && s.a[2] < BAD_AUSSEN.z1 + 2);
  assert.equal(nah.length, 0);
  const A = BAD_AUSSEN;
  for (const [a, b] of [[[A.x0, 0.2, A.z0], [A.x1, 3.2, A.z1]], [[A.x0, 3.2, A.z0], [A.x1, 0.2, A.z1]], [[A.x0, 1.5, A.z1], [A.x1, 1.5, A.z0]]]) assert.equal(zugKreuzt(a, b, 0.5), false);
});

test("Platz: Weg von der Hoftür zur Hüpfburg führt am Bad vorbei (zwischen Pool und Kissenrand)", () => {
  const weg = [[-20.6, 9], [-21.4, 12.4], [-35.4, 12.4], [-35.4, 16.8]];
  for (let i = 0; i + 1 < weg.length; i += 1) {
    for (let k = 0; k <= 20; k += 1) {
      const x = weg[i][0] + ((weg[i + 1][0] - weg[i][0]) * k) / 20;
      const z = weg[i][1] + ((weg[i + 1][1] - weg[i][1]) * k) / 20;
      const imAussen = x > BAD_AUSSEN.x0 && x < BAD_AUSSEN.x1 && z > BAD_AUSSEN.z0 && z < BAD_AUSSEN.z1;
      assert.ok(!imAussen, `${x}|${z} läge im Bad`);
    }
  }
});

test("Einsinken: stehend schauen nur Kopf und Augen heraus, abgetaucht ist man ganz drunter, obenauf halb", () => {
  const mitte = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2];
  const auge = AUGE_FIGUR + badSoll(...mitte);
  assert.ok(auge > B.oben + 0.3 && auge < B.oben + 0.6, `Augen ${auge.toFixed(2)} knapp über den Bällen`);
  // abgetaucht (Haltung „sitzt“: die Figur sitzt dazu noch 0,33 m tiefer) — auch der Scheitel (2,5 m) bleibt drunter
  assert.ok(2.5 + badSoll(...mitte, "sitzt") < B.oben, "abgetaucht: ganz unter den Bällen");
  assert.ok(badSoll(...mitte, "liegt") > badSoll(...mitte), "obenauf liegt man höher als man steht");
  assert.ok(badSoll(...mitte, "liegt") < 0, "… aber noch eingesunken");
  // im Sprung zählt das Bad nicht (man schießt heraus), beim Landen wieder
  assert.equal(badSoll(...mitte, null, 0.5), 0);
  assert.equal(badSoll(...mitte, null, 0.1), B.stehen);
  // auf dem Kissenrand steht man auf dem Polster, daneben auf dem Hof
  assert.ok(aufBadRand(B.x0 - B.rand / 2, mitte[1]));
  assert.equal(badSoll(B.x0 - B.rand / 2, mitte[1]), B.randHoch);
  assert.equal(badSoll(B.x0 - B.rand - 0.1, mitte[1]), 0);
  assert.ok(!imBaellebad(B.x0 - 0.01, mitte[1]) && imBaellebad(B.x0 + 0.01, mitte[1]));
  assert.ok(B.lauf > 0 && B.lauf < 1, "darin langsamer");
});

test("Bälle weichen aus: aus dem Platz der Person hinaus, häufen sich am Rand, bleiben im Bad", () => {
  const p = { x: -24, z: 16, r: badPlatz(null), laeuft: false };
  const mitten = ballAusweichen(-24.05, 16.02, [p]);
  assert.ok(Math.hypot(mitten.x - p.x, mitten.z - p.z) >= p.r + B.ball - 1e-9, "aus dem Platz hinaus");
  assert.ok(mitten.dy > 0 && mitten.dy <= B.ball * 2.2);
  // genau in der Mitte: nicht durch null teilen
  const genau = ballAusweichen(-24, 16, [p]);
  assert.ok(Number.isFinite(genau.x) && Number.isFinite(genau.z));
  // weit weg: bleibt, wo er ist
  assert.deepEqual(ballAusweichen(-26.5, 14.5, [p]), { x: -26.5, z: 14.5, dy: 0 });
  // wer am Rand steht, schiebt die Bälle nicht über den Rand hinaus
  const amRand = ballAusweichen(B.x0 + 0.1, 16, [{ x: B.x0 + 0.2, z: 16, r: 0.58, laeuft: true }]);
  assert.ok(amRand.x > B.x0 && amRand.x < B.x1);
  // viele Leute auf einem Haufen: der Hügel bleibt flach
  const viele = Array.from({ length: 8 }, (_, i) => ({ x: -24 + Math.cos(i) * 0.9, z: 16 + Math.sin(i) * 0.9, r: 0.58, laeuft: true }));
  assert.ok(ballAusweichen(-24, 16, viele).dy <= B.ball * 2.2);
  assert.ok(badPlatz("sitzt") < badPlatz(null) && badPlatz(null) < badPlatz("liegt"));
  // abgetaucht: die Bälle bleiben über einem liegen und wölben sich nur ein wenig (man ist ganz verdeckt)
  const taucher = { x: -24, z: 16, r: badPlatz("sitzt"), laeuft: false };
  const drueber = ballAusweichen(-24.02, 16.01, [taucher]);
  assert.equal(drueber.x, -24.02);
  assert.equal(drueber.z, 16.01);
  assert.ok(drueber.dy > 0 && drueber.dy < B.ball);
  assert.equal(ballAusweichen(-25, 16, [taucher]).dy, 0, "weiter weg kein Buckel");
});
