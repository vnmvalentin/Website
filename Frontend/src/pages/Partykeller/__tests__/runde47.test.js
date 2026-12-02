// npm test -- Partykeller — Runde 47 (28.11.2026): Leinwand auch auf der Achterbahn, Klaps als Soloaktion. (Die
// automatische Lichtshow von Runde 47 ist in Runde 48 der Show des DJs gewichen: runde48.test.js.)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { HOCHHAEUSER, ROEHRE, TOR, bahnStand, bahnZeiten, roehrenStuecke, strecke, zugMatrix } from "../achterbahn.js";
import { ZWEI } from "../zuzweit.js";

test("Leinwand auf der Achterbahn: erst draußen hoch, passt durch Röhren und an Hochhäusern vorbei, nach der Landung weg", () => {
  // Maße der Leinwand aus scene/technik.js (SCHIRM) und die Oberkante der Bühne (DECK 0,15 + 8 cm Podest)
  const quelle = fs.readFileSync(new URL("../scene/technik.js", import.meta.url), "utf8");
  const m = quelle.match(/export const SCHIRM = \{ b: ([\d.]+), h: ([\d.]+), unten: ([\d.]+), z: (-?[\d.]+)/);
  assert.ok(m, "SCHIRM gefunden");
  const SB = { b: Number(m[1]), h: Number(m[2]), unten: Number(m[3]), z: Number(m[4]) };
  const deck = 0.23;
  const z = bahnZeiten();
  const draussen = z.torZu - TOR.zuNach;
  for (let sek = 0; sek < draussen; sek += 0.5) assert.equal(bahnStand(sek).schirm, 0, `drinnen ${sek}`);
  assert.equal(bahnStand(draussen + 10).schirm, 1);
  assert.equal(bahnStand(z.landung + 1.5).schirm, 0, "nach der Landung versenkt");
  // Ecken der Leinwand entlang der Fahrt: Abstand zur Achse der Röhre und zu den Hochhäusern
  const st = strecke();
  const roehren = roehrenStuecke();
  const mat = new Array(16);
  const ecken = [];
  for (const x of [-SB.b / 2, SB.b / 2]) for (const y of [deck + SB.unten, deck + SB.unten + SB.h]) ecken.push([x, y, SB.z]);
  let weitesteRoehre = 0;
  let naechstesHaus = Infinity;
  for (let sek = draussen; sek < z.fahrtEnde; sek += 0.1) {
    const b = bahnStand(sek);
    zugMatrix(b, mat);
    const welt = (p) => [mat[0] * p[0] + mat[4] * p[1] + mat[8] * p[2] + mat[12], mat[1] * p[0] + mat[5] * p[1] + mat[9] * p[2] + mat[13], mat[2] * p[0] + mat[6] * p[1] + mat[10] * p[2] + mat[14]];
    const i0 = b.s === null ? -1 : Math.floor(b.s / st.ds);
    const inRoehre = roehren.some((r) => i0 >= r.von + 2 && i0 <= r.bis - 2);
    for (const e of ecken) {
      const w = welt(e);
      for (const h of HOCHHAEUSER) {
        if (w[1] > h.h) continue;
        naechstesHaus = Math.min(naechstesHaus, Math.hypot(Math.max(Math.abs(w[0] - h.x) - h.b / 2, 0), Math.max(Math.abs(w[2] - h.z) - h.t / 2, 0)));
      }
      if (!inRoehre) continue;
      let best = Infinity;
      for (let i = Math.max(0, i0 - 60); i < Math.min(st.n, i0 + 60); i += 1) {
        const c = st.pos[i].map((v, k) => v + st.oben[i][k] * ROEHRE.mitte);
        const d = w.map((v, k) => v - c[k]);
        const l = d[0] * st.vorn[i][0] + d[1] * st.vorn[i][1] + d[2] * st.vorn[i][2];
        if (Math.abs(l) > st.ds) continue;
        best = Math.min(best, Math.hypot(...d.map((v, k) => v - st.vorn[i][k] * l)));
      }
      if (Number.isFinite(best)) weitesteRoehre = Math.max(weitesteRoehre, best);
    }
  }
  assert.ok(weitesteRoehre > 5 && weitesteRoehre < ROEHRE.r - 0.25, `in der Röhre höchstens ${weitesteRoehre.toFixed(2)} m von der Mitte`);
  assert.ok(naechstesHaus > 2, `zu den Hochhäusern mindestens ${naechstesHaus.toFixed(2)} m`);
});

test("Klaps: ohne Frage (Soloaktion), nur bei Riesen-Hintern", () => {
  const k = ZWEI.find((z) => z.id === "klaps");
  assert.equal(k.solo, true);
  assert.equal(k.nurPo, true);
});
