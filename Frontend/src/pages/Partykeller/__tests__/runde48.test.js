// npm test -- Partykeller — Runde 48 (28.11.2026): Lichtshow des DJs je Lied (aufnehmen), aufs Bett springen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { SHOW_EFFEKTE, SHOW_REGLER, SHOW_SCHALTER, fuegeAn, grundstellung, liedStelle, schrittAus } from "../lichtshow.js";
import { BETT_OBEN, BETT_ZONE, EBENE, VIP_RAEUME, aufBett, begrenzeOben, inBettZone } from "../ebenen.js";

const require = createRequire(import.meta.url);
const BP = require("../../../../../Backend/partykeller/party.js");
const BA = require("../../../../../Backend/partykeller/aussen.js");

test("Lichtshow: Licht und Effekte gehören dazu, Musik und Ereignisse nicht; der Server nimmt dieselben Namen", () => {
  assert.deepEqual(schrittAus({ art: "effekt", effekt: "konfetti" }, 12.345), { t: 12.3, e: "konfetti" });
  assert.deepEqual(schrittAus({ art: "regler", farbe: 2, laser: false, laut: 80 }, 3), { t: 3, r: { farbe: 2, laser: false } });
  assert.deepEqual(schrittAus({ art: "regler", eigen: ["#ff0000", "#0000ff"] }, 1).r, { eigen: ["#ff0000", "#0000ff"] });
  assert.equal(schrittAus({ art: "regler", laut: 80 }, 3), null, "Lautstärke gehört nicht zur Lichtshow");
  for (const art of ["video", "flug", "drop", "wunsch", "weiter"]) assert.equal(schrittAus({ art }, 3), null);
  // dieselben Namen wie am Server (sonst fiele ein Schritt beim Prüfen weg)
  for (const e of SHOW_EFFEKTE) assert.ok(BP.EFFEKTE.includes(e), e);
  const roh = [{ t: 1, r: Object.fromEntries([...SHOW_REGLER.map((n) => [n, 1]), ...SHOW_SCHALTER.map((n) => [n, true])]) }, ...SHOW_EFFEKTE.map((e, i) => ({ t: 2 + i, e }))];
  const geprueft = BP.sauberShow(roh);
  assert.equal(geprueft.length, roh.length, "der Server behält jeden Schritt");
  assert.deepEqual(Object.keys(geprueft[0].r).sort(), [...SHOW_REGLER, ...SHOW_SCHALTER].sort());
});

test("Lichtshow: Grundstellung beim Start, Regler-Ziehen wird zusammengelegt, Stelle im Lied", () => {
  const party = { farbe: 3, strobo: 1, rauch: 40, laser: true, kugel: false, kegel: true, boden: true, uv: false, pyro: true, eigen: ["#111111", "#222222"], laut: 70 };
  const g = grundstellung(party, 0);
  assert.deepEqual(g, { t: 0, r: { farbe: 3, strobo: 1, rauch: 40, laser: true, kugel: false, kegel: true, boden: true, uv: false, pyro: true, eigen: ["#111111", "#222222"] } });
  const s = [g];
  fuegeAn(s, { t: 5, r: { rauch: 50 } });
  fuegeAn(s, { t: 5.1, r: { rauch: 60 } });
  fuegeAn(s, { t: 5.2, e: "blitz" });
  fuegeAn(s, { t: 9, r: { rauch: 70 } });
  assert.deepEqual(s.map((x) => x.t), [0, 5, 5.2, 9]);
  assert.equal(s[1].r.rauch, 60);
  assert.equal(liedStelle({ startAt: 10_000, pauseBei: null }, 22_500), 12.5);
  assert.equal(liedStelle({ startAt: 10_000, pauseBei: 4 }, 99_000), 4);
  assert.equal(liedStelle(null, 1), 0);
});

test("Bett: Matratze im roten Zimmer, Zone bis an die Flächen ringsum — am Server genauso begehbar", () => {
  const bett = VIP_RAEUME.bett;
  assert.ok(BETT_OBEN.x0 > bett.x0 + 0.5 && BETT_OBEN.x1 < bett.x1 && BETT_OBEN.z0 > bett.z0 && BETT_OBEN.z1 < bett.z1, "auf der Matratze");
  assert.equal(aufBett(EBENE.empore, -24.4, -9.7), true);
  assert.equal(aufBett(EBENE.saal, -24.4, -9.7), false, "nur oben im roten Zimmer");
  assert.equal(inBettZone(EBENE.empore, -23.0, -9.7), true, "zwischen Matratze und Boden");
  const amServer = BA.OBEN[2].find((f) => Math.abs(f.x0 - BETT_ZONE.x0) < 0.01 && Math.abs(f.z0 - BETT_ZONE.z0) < 0.01);
  assert.ok(amServer && Math.abs(amServer.x1 - BETT_ZONE.x1) < 0.01 && Math.abs(amServer.z1 - BETT_ZONE.z1) < 0.01, "Server kennt die Zone");
  // ohne Sprung schiebt einen das Bett weg, im Sprung kommt man hinauf
  const ohne = begrenzeOben(EBENE.empore, -24.4, -9.7);
  assert.equal(aufBett(EBENE.empore, ohne.x, ohne.z), false);
  const mit = begrenzeOben(EBENE.empore, -24.4, -9.7, true);
  assert.deepEqual([mit.x, mit.z], [-24.4, -9.7]);
  // die Zone stößt lückenlos an die Fläche vor dem Bett (sonst käme man im Sprung nicht hinüber)
  const vor = begrenzeOben(EBENE.empore, BETT_ZONE.x1 + 0.05, -9.7, true);
  assert.ok(Math.abs(vor.x - (BETT_ZONE.x1 + 0.05)) < 1e-9, "vor dem Bett ist begehbar");
  for (let x = BETT_ZONE.x1; x > BETT_OBEN.x1; x -= 0.1) {
    const p = begrenzeOben(EBENE.empore, x, -9.7, true);
    assert.ok(Math.abs(p.x - x) < 1e-9, `im Sprung über ${x.toFixed(2)}`);
  }
});
