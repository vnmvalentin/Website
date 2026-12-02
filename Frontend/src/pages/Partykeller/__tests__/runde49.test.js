// Runde 49 (28.11.2026): Achterbahn ohne Bremsen in Weltraum und Unterwasser, keine Balken mehr im Zug, Trichter ohne
// Fahrt durch die Wand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCHIENE_TIEF, TRICHTER, WELTRAUM, ZUG_HUELLE, bahnStand, bahnZeiten, halleBei, strecke, stuetzen, trichterR, trichterRand, zugMatrix } from "../achterbahn.js";

/** Punkt p (Welt) in Saal-Koordinaten des Zugs im Stand s. */
function lokal(s, p) {
  const m = zugMatrix(s);
  const d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]];
  return [m[0] * d[0] + m[1] * d[1] + m[2] * d[2], m[4] * d[0] + m[5] * d[1] + m[6] * d[2], m[8] * d[0] + m[9] * d[1] + m[10] * d[2]];
}
function welt(s, p) {
  const m = zugMatrix(s);
  return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
}

test("Weltraum und Unterwasser: kein Abbremsen mehr — das Tempo bleibt drinnen über 22 m/s (vorher fiel es auf 8 bzw. 10)", () => {
  const st = strecke();
  for (const name of ["all", "wasser"]) {
    const vs = [];
    for (let i = 0; i < st.n; i += 1) if (halleBei(st.pos[i])?.name === name) vs.push(st.v[i]);
    assert.ok(vs.length > 50, name);
    assert.ok(Math.min(...vs) > 22, `${name}: langsamste Stelle ${Math.min(...vs).toFixed(1)} m/s`);
    // gleichmäßig: zwischen schnellster und langsamster Stelle höchstens 10 %
    assert.ok(Math.max(...vs) / Math.min(...vs) < 1.1, `${name}: ${Math.min(...vs).toFixed(1)}…${Math.max(...vs).toFixed(1)} m/s`);
  }
});

test("Weltraum: eine Runde um die Erde — die zweite Gerade läuft mindestens 12 m unter der Einfahrt", () => {
  const st = strecke();
  let min = Infinity;
  for (let i = st.schieneAb; i < st.n; i += 2) {
    const p = st.pos[i];
    if (halleBei(p)?.name !== "all") continue;
    for (let j = i + 120; j < st.n; j += 2) {
      const q = st.pos[j];
      if (halleBei(q)?.name !== "all") continue;
      if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 14) min = Math.min(min, Math.abs(p[1] - q[1]));
    }
  }
  assert.ok(min >= 12, `übereinander nur ${min.toFixed(1)} m`);
  // die Runde liegt ganz in der Halle (mit der halben Breite des Zugs zu den Wänden)
  assert.ok(WELTRAUM.x - WELTRAUM.r - 6.6 > -168 && WELTRAUM.x + WELTRAUM.r + 6.6 < -100);
  assert.ok(WELTRAUM.zS - WELTRAUM.r - 6.6 > -212 && WELTRAUM.zN + WELTRAUM.r + 6.6 < -116);
});

test("Die eigene Schiene kommt nirgends durch die Tanzfläche (Runde 48: in Senken bis 2,6 m darüber, 22 s der Fahrt)", () => {
  const st = strecke();
  let hoch = -Infinity;
  let bei = 0;
  for (let i = st.schieneAb + 10; i < st.n; i += 1) {
    const s = { pos: st.pos[i], q: st.q[i] };
    for (let j = Math.max(st.schieneAb, i - 24); j <= Math.min(st.n - 1, i + 24); j += 1) {
      const P = st.pos[j];
      const U = st.oben[j];
      const l = lokal(s, [P[0] - U[0] * SCHIENE_TIEF, P[1] - U[1] * SCHIENE_TIEF, P[2] - U[2] * SCHIENE_TIEF]);
      if (Math.abs(l[0]) < 6.6 && l[2] > -13 && l[2] < 2.8 && l[1] > hoch) {
        hoch = l[1];
        bei = i;
      }
    }
  }
  // (Oberkante der Schiene; die Schwellen liegen 20 cm tiefer — 10 cm sieht man nicht)
  assert.ok(hoch < 0.1, `Schiene ${hoch.toFixed(2)} m über dem Boden bei ${st.pos[bei].map((v) => v.toFixed(0))}`);
});

test("Keine Stütze im Weg: der Zug fährt durch keine (Stand alle 0,05 s, Hülle mit Leinwand)", () => {
  const liste = stuetzen();
  assert.ok(liste.length > 100, `${liste.length} Stützen`);
  assert.ok(liste.filter((s) => s.art === "bein").length >= 8, "der Trichter steht auf Beinen");
  const z = bahnZeiten();
  for (let t = 10; t < z.fahrtEnde; t += 0.05) {
    const s = bahnStand(t);
    for (const st of liste) {
      // grob: nur, was in der Nähe ist
      const mx = (st.a[0] + st.b[0]) / 2;
      const mz = (st.a[2] + st.b[2]) / 2;
      if (Math.abs(mx - s.pos[0]) > 22 || Math.abs(mz - s.pos[2]) > 22) continue;
      // die Stütze in Stücken von 0,5 m: liegt eines in der Hülle?
      const lang = Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1], st.b[2] - st.a[2]);
      for (let k = 0; k <= lang; k += 0.5) {
        const f = k / lang;
        const l = lokal(s, [st.a[0] + (st.b[0] - st.a[0]) * f, st.a[1] + (st.b[1] - st.a[1]) * f, st.a[2] + (st.b[2] - st.a[2]) * f]);
        for (const h of ZUG_HUELLE) {
          const drin = l[0] > h.x0 - st.r && l[0] < h.x1 + st.r && l[1] > h.y0 - st.r && l[1] < h.y1 + st.r && l[2] > h.z0 - st.r && l[2] < h.z1 + st.r;
          assert.ok(!drin, `${st.art} bei ${st.a[0].toFixed(0)}/${st.a[2].toFixed(0)} im Zug (${t.toFixed(2)} s)`);
        }
      }
    }
  }
});

test("Trichter: der Zug kommt über den Rand herein und ragt nirgends durch die Wand (Nutzer: „lila Nebelwand“)", () => {
  const T = TRICHTER;
  // der Rand läuft eine Runde hinunter: an der Stufe 12 m Unterschied, sonst überall über der obersten Windung
  const stufe = -Math.PI / 2 + T.stufe;
  assert.ok(Math.abs(trichterRand(stufe + 1e-6) - T.wandOben) < 1e-3);
  assert.ok(Math.abs(trichterRand(stufe - 1e-6) - (T.wandOben - (T.oben - T.unten) / T.runden)) < 1e-3);
  const ecken = [];
  for (const h of ZUG_HUELLE) for (const x of [h.x0, h.x1]) for (const y of [h.y0, h.y1]) for (const z of [h.z0, h.z1]) ecken.push([x, y, z]);
  const z = bahnZeiten();
  let geprueft = 0;
  for (let t = 10; t < z.fahrtEnde; t += 0.05) {
    const s = bahnStand(t);
    for (const e of ecken) {
      const w = welt(s, e);
      if (w[1] < T.wandUnten) continue;
      const winkel = Math.atan2(w[2] - T.z, w[0] - T.x);
      if (w[1] > trichterRand(winkel)) continue;
      const r = Math.hypot(w[0] - T.x, w[2] - T.z);
      const wand = trichterR(w[1]) + T.abstand;
      // (nur von innen: wer außen an der Wand vorbeifährt, ist nicht drin)
      const innen = Math.hypot(s.pos[0] - T.x, s.pos[2] - T.z) < trichterR(Math.max(T.unten, Math.min(T.oben, s.pos[1]))) + T.abstand;
      if (!innen) continue;
      geprueft += 1;
      assert.ok(r < wand, `Ecke ${e} bei ${t.toFixed(2)} s: ${r.toFixed(2)} m vom Mittelpunkt, Wand bei ${wand.toFixed(2)}`);
    }
  }
  assert.ok(geprueft > 1000, `${geprueft} Ecken geprüft`);
});

test("Festwiese: Ringe um die Schrauben, durch die der Zug rollt, ohne sie zu streifen; alles andere weit weg", async () => {
  const { BALLONS, MASTEN, RIESENRAD, RING_DICKE, SCHRAUBE, TRICHTER_KUGEL, ZELTE, feldRinge, ringPunkte } = await import("../feld.js");
  const ringe = feldRinge();
  assert.ok(ringe.length >= 10, `${ringe.length} Ringe`);
  assert.ok(ringe.every((x) => x > SCHRAUBE.x0 && x < SCHRAUBE.x1));
  const z = bahnZeiten();
  const st = strecke();
  for (let t = 10; t < z.fahrtEnde; t += 0.05) {
    const s = bahnStand(t);
    if (Math.abs(s.pos[2] - SCHRAUBE.z) > 30 || s.pos[0] < SCHRAUBE.x0 - 30 || s.pos[0] > SCHRAUBE.x1 + 30) continue;
    for (const x of ringe) {
      if (Math.abs(x - s.pos[0]) > 20) continue;
      for (const p of ringPunkte(x, 64)) {
        const l = lokal(s, p);
        for (const h of ZUG_HUELLE) {
          const r = RING_DICKE;
          assert.ok(!(l[0] > h.x0 - r && l[0] < h.x1 + r && l[1] > h.y0 - r && l[1] < h.y1 + r && l[2] > h.z0 - r && l[2] < h.z1 + r), `Ring bei x ${x} im Zug (${t.toFixed(2)} s)`);
        }
      }
    }
  }
  // Riesenrad, Zelte, Masten, Ballons, Discokugel: weit weg von der Strecke (Abstand zum Drehpunkt; der Zug reicht gut
  // 10 m weit)
  const abstand = (x, y, zz) => Math.min(...st.pos.slice(st.schieneAb).map((p) => Math.hypot(p[0] - x, p[1] - y, p[2] - zz)));
  const waag = (x, zz, hoch) => Math.min(...st.pos.slice(st.schieneAb).filter((p) => p[1] > -1 && p[1] < hoch + 12).map((p) => Math.hypot(p[0] - x, p[2] - zz)));
  assert.ok(waag(RIESENRAD.x, RIESENRAD.z, RIESENRAD.mitte + RIESENRAD.r) > RIESENRAD.r + 12, "Riesenrad");
  for (const zt of ZELTE) assert.ok(waag(zt.x, zt.z, zt.h) > zt.r + 12, `Zelt bei ${zt.x}/${zt.z}`);
  for (const m of MASTEN) assert.ok(waag(m.x, m.z, m.h) > 12, `Mast bei ${m.x}/${m.z}`);
  for (const b of BALLONS) assert.ok(abstand(b.x, b.y, b.z) > b.r * 2 + 15, "Ballon");
  assert.ok(abstand(TRICHTER_KUGEL.x, TRICHTER_KUGEL.y, TRICHTER_KUGEL.z) > TRICHTER_KUGEL.r + 11, "Discokugel");
});
