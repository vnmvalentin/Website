// npm test -- Partykeller — auf Sofas und Tische springen (29.11.2026, ../moebel.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { EBENE, EMPORE_HINDERNISSE, KABINEN, KELLER_HINDERNISSE, OBEN, begrenzeOben } from "../ebenen.js";
import { KABINE_BANK, MOEBEL_HOCH, OBERFLAECHEN, SAAL_ECKEN, landeAuf, oberflaecheBei, ueberHindernis } from "../moebel.js";

const BLOB = 0.45; // scene/saal.js: so weit sind die Hindernisse im Saal aufgeblasen
const drin = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
// Hindernisse der Sitzecken im Saal wie in scene/saal.js (aufgeblasen um BLOB); der Tisch ist dort ein Kreis
const saalHindernisse = SAAL_ECKEN.flatMap((z) => [
  { x0: -Infinity, x1: -18.8 + BLOB, z0: z - 2.05 - BLOB, z1: z + 2.05 + BLOB, sprung: MOEBEL_HOCH.saalSofa },
  { x0: -18.3 - BLOB, x1: -15.7 + BLOB, z0: z - 2.7 - BLOB, z1: z - 1.72 + BLOB, sprung: MOEBEL_HOCH.saalSofa },
  { kreis: true, x: -16.9, z, r: 0.8 + BLOB, sprung: MOEBEL_HOCH.saalTisch },
]);
const hindernisseDer = (ebene) => (ebene === EBENE.saal ? saalHindernisse : ebene === EBENE.empore ? EMPORE_HINDERNISSE : KELLER_HINDERNISSE);
const trifft = (h, x, z) => (h.kreis ? Math.hypot(x - h.x, z - h.z) < h.r : drin(h, x, z));

test("jede Oberfläche liegt ganz in einem Hindernis, das sie trägt — am Boden kommt man nicht hinauf", () => {
  assert.ok(OBERFLAECHEN.length >= 9 + 5 + 9 + 8, `${OBERFLAECHEN.length} Flächen`);
  for (const o of OBERFLAECHEN) {
    const ecken = [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1], [(o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2]];
    for (const [x, z] of ecken) {
      const traeger = hindernisseDer(o.ebene).filter((h) => typeof h.sprung === "number" && trifft(h, x, z));
      assert.ok(traeger.length, `Fläche ${JSON.stringify(o)} Punkt ${x},${z}: kein Hindernis`);
      // am Boden kommt man nicht hinein (eine Sitzgruppe zählt ab ihrer niedrigsten Fläche)
      for (const h of traeger) assert.ok(h.sprung >= 0.3 && h.sprung <= o.hoch + 1e-9, `Sprunghöhe ${h.sprung} für ${o.hoch}`);
    }
    assert.ok(o.x0 < o.x1 && o.z0 < o.z1 && o.hoch > 0.3 && o.hoch < 0.6);
  }
});

test("oben: die Flächen liegen in den begehbaren Flächen der Ebene (sonst schiebt der Server die Figur herunter)", () => {
  for (const o of OBERFLAECHEN.filter((x) => x.ebene !== EBENE.saal)) {
    const flaechen = Array.isArray(OBEN[o.ebene]) ? OBEN[o.ebene] : [OBEN[o.ebene]];
    for (const [x, z] of [[o.x0, o.z0], [o.x1, o.z1]]) assert.ok(flaechen.some((f) => x >= f.x0 - 1e-9 && x <= f.x1 + 1e-9 && z >= f.z0 - 1e-9 && z <= f.z1 + 1e-9), `${o.ebene}: ${x},${z}`);
  }
});

test("zu Fuß nicht aufs Möbel, im Sprung schon; landen über dem Möbel → oben", () => {
  // VIP-Sofa an der Wand über der Bar: Mitte der Fläche
  const vip = OBERFLAECHEN.find((o) => o.ebene === EBENE.empore && o.art === "sofa");
  const mx = (vip.x0 + vip.x1) / 2;
  const mz = (vip.z0 + vip.z1) / 2;
  const amBoden = begrenzeOben(EBENE.empore, mx, mz, false, 0);
  assert.ok(Math.hypot(amBoden.x - mx, amBoden.z - mz) > 0.3, "am Boden: hinausgeschoben");
  const imSprung = begrenzeOben(EBENE.empore, mx, mz, false, 0.6);
  assert.deepEqual([imSprung.x, imSprung.z], [mx, mz], "im Sprung: darüber");
  assert.equal(oberflaecheBei(EBENE.empore, mx, mz), MOEBEL_HOCH.vipSofa);
  // knapp neben der Fläche und fast unten: landet auf ihr
  const l = landeAuf(EBENE.empore, vip.x0 - 0.3, mz, 0.45);
  assert.ok(l && l.hoch === MOEBEL_HOCH.vipSofa && l.x === vip.x0, "gelandet");
  assert.equal(landeAuf(EBENE.empore, mx, vip.z1 + 0.9, 0.45), null, "zu weit weg");
  assert.equal(ueberHindernis({ sprung: 0.52 }, 0.3), false);
  assert.equal(ueberHindernis({ sprung: 0.52 }, 0.5), true);
  assert.equal(ueberHindernis({}, 9), false, "ohne sprung nie");
});

test("Karaoke-Bänke: am Boden bleibt man 0,5 m vor der Wand, oben steht man 0,4–0,45 m davor", () => {
  for (const k of KABINEN) {
    const z = (k.z0 + k.z1) / 2 + KABINE_BANK.vor;
    // auch hinter der Mitte des Streifens (großer Schritt) geht es zur Raummitte hinaus, nie zur Wand
    const unten = begrenzeOben(EBENE.keller, k.x0 + 0.42, z, false, 0);
    assert.ok(Math.abs(unten.x - (k.x0 + 0.5)) < 1e-9, `unten ${unten.x}`);
    assert.ok(Math.abs(begrenzeOben(EBENE.keller, k.x1 - 0.42, z, false, 0).x - (k.x1 - 0.5)) < 1e-9, "rechte Wand");
    const zuFuss = begrenzeOben(EBENE.keller, k.x0 + 0.48, z, false, 0);
    assert.ok(Math.abs(zuFuss.x - (k.x0 + 0.5)) < 1e-9, `zu Fuß vor der Bank: ${zuFuss.x}`);
    const oben = begrenzeOben(EBENE.keller, k.x0 + 0.42, z, false, 0.45);
    assert.ok(Math.abs(oben.x - (k.x0 + 0.42)) < 1e-9, "im Sprung auf der Bank");
    assert.equal(oberflaecheBei(EBENE.keller, k.x0 + 0.42, z), MOEBEL_HOCH.bank);
    assert.equal(oberflaecheBei(EBENE.keller, k.x1 - 0.42, z), MOEBEL_HOCH.bank);
  }
});

test("Saal: auf den Tisch einer Sitzecke, nicht auf den Boden daneben", () => {
  for (const z of SAAL_ECKEN) {
    assert.equal(oberflaecheBei(EBENE.saal, -16.9, z), MOEBEL_HOCH.saalTisch);
    assert.equal(oberflaecheBei(EBENE.saal, -19.2, z), MOEBEL_HOCH.saalSofa);
    assert.equal(oberflaecheBei(EBENE.saal, -14, z), 0);
  }
});
