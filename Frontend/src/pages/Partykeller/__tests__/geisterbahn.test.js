// npm test -- Partykeller — Geisterbahn (Runde 71, neu gebaut in Runde 73; ../geisterbahn.js): Aufzüge und Türen folgen
// allein aus der Zeit und passen zu den Wagen, die meisten Schrecks kommen im Rollen, es gibt Halte ohne Schreck, die
// Sitze liegen nebeneinander, und aus Lights Out ist nichts mehr dabei.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUFZUEGE, GEISTER, GEISTER_HINDERNISSE, KULISSE, RAEUME, RUNDE_S, TAKT, WAGEN_MASS, aufzugStand, fahrplan, ortBei, raumBei, schreckZeiten, sitzOrt, standBei, stilleHalte, strecke, tuerWinkel, wagenOrt } from "../geisterbahn.js";

const T0 = 35_000 * 1_234_567; // eine beliebige Abfahrt

test("Aufzüge: wer auf die Bühne rollt, findet sie bereit; wer darauf steht, fährt mit ihr", () => {
  const M = fahrplan().marken;
  for (let ms = T0; ms < T0 + RUNDE_S * 1000; ms += 100) {
    for (let w = 0; w < TAKT.wagen; w += 1) {
      const o = wagenOrt(w, ms);
      if (o.phase !== "fahrt") continue;
      const A = aufzugStand("A", ms);
      const B = aufzugStand("B", ms);
      // (2 cm Spiel: die Stützstellen liegen alle 5 cm, am Übergang zur senkrechten Fahrt taucht der Wagen 1,4 cm früher ab)
      if (o.tau > M.aufzugA - 4 && o.tau < M.aufzugA) assert.ok(Math.abs(A.y - GEISTER.boden) < 0.02, `A nicht oben, als Wagen ${w} kommt (${o.tau.toFixed(1)} s)`);
      if (o.tau >= M.aufzugA && o.tau <= M.unten) assert.ok(Math.abs(A.y - o.y) < 1e-9 && A.wagen === w);
      if (o.tau > M.aufzugB - 4 && o.tau < M.aufzugB) assert.ok(Math.abs(B.y - GEISTER.tief) < 0.02, `B nicht unten, als Wagen ${w} kommt`);
      if (o.tau >= M.aufzugB && o.tau <= M.oben) assert.ok(Math.abs(B.y - o.y) < 1e-9 && B.wagen === w);
      // steht ein Wagen über einem Schacht (nicht auf dem Boden), steht er auf der Bühne
      for (const [n, F] of [["A", AUFZUEGE.A], ["B", AUFZUEGE.B]]) {
        const ueber = Math.abs(o.x - F.x) < F.b / 2 && Math.abs(o.z - F.z) < F.t / 2;
        if (ueber && o.y > GEISTER.tief + 0.01 && o.y < GEISTER.boden - 0.01) assert.ok(Math.abs(aufzugStand(n, ms).y - o.y) < 1e-9, `Wagen ${w} schwebt im Schacht ${n}`);
      }
    }
  }
});

test("Türen: offen, solange ein Wagen in der Fassade steckt, sonst zu oder ausschwingend", () => {
  const B = strecke();
  const z1 = GEISTER.haus.z1;
  let geprueft = 0;
  for (let ms = T0; ms < T0 + RUNDE_S * 1000; ms += 100) {
    for (let w = 0; w < TAKT.wagen; w += 1) {
      const o = wagenOrt(w, ms);
      if (o.phase !== "fahrt" || Math.abs(o.y - GEISTER.boden) > 0.01) continue;
      // steckt der Wagen (1,9 m lang) in der Ebene der Fassade? (nur gerade durch die Tür — dort fährt er längs z)
      for (const [n, T] of [["A", GEISTER.tuerA], ["B", GEISTER.tuerB]]) {
        if (Math.abs(o.x - T.x) > 0.3) continue;
        if (Math.abs(o.z - z1) < WAGEN_MASS.lang / 2 + 0.05) {
          assert.ok(Math.abs(tuerWinkel(n, ms)) > 1.2, `Tür ${n} zu, Wagen ${w} steckt darin (${o.tau.toFixed(1)} s)`);
          geprueft += 1;
        }
      }
    }
  }
  assert.ok(geprueft > 20, String(geprueft));
  assert.ok(B.lang > 100);
  // ohne Wagen in der Nähe: zu (gleich nach einer Runde ohne Durchfahrt — mitten zwischen zwei Durchfahrten)
  const M = fahrplan().marken;
  const ruhig = T0 + (M.aufzugA + 6) * 1000;
  assert.ok(Math.abs(tuerWinkel("A", ruhig)) < 0.02 && Math.abs(tuerWinkel("B", ruhig)) < 0.02);
});

test("Schrecks: in der Reihenfolge der Strecke, die meisten im Rollen; Halte auch ohne Schreck (Runde 73)", () => {
  const Z = schreckZeiten();
  const folge = ["sacken", "fensterGeist", "spiegelGeist", "spinne", "fledermaus", "sense", "falsch", "finale"];
  assert.deepEqual(Object.keys(Z).sort(), [...folge].sort());
  for (let i = 1; i < folge.length; i += 1) assert.ok(Z[folge[i]] > Z[folge[i - 1]] + 7, `${folge[i]} zu dicht an ${folge[i - 1]}`);
  const rollt = (t) => Math.abs(standBei(t + 0.2).s - standBei(t - 0.2).s) > 1e-3;
  const imRollen = folge.filter((n) => n !== "sacken" && rollt(Z[n]));
  assert.ok(imRollen.length >= 6, imRollen.join(","));
  // die stillen Halte: der Wagen steht, und in ihnen und 3 s danach kommt kein Schreck
  for (const [n, [a, b]] of Object.entries(stilleHalte())) {
    assert.ok(b - a > 2.5 && !rollt((a + b) / 2), n);
    for (const z of Object.values(Z)) assert.ok(z < a || z > b + 3, `${n}: Schreck bei ${z.toFixed(1)} s`);
  }
  // falscher Ausgang: der Wagen steht, der Schreck kommt erst nach gut vier Sekunden
  assert.ok(!rollt(Z.falsch) && Z.falsch - fahrplan().marken.falschHalt > 3.5);
  // jeder Schreck unten in seinem Raum; das Finale oben in der Tür B
  const raum = { fensterGeist: "fenster", spiegelGeist: "spiegel", spinne: "spinnen", fledermaus: "gruft", sense: "gruft", falsch: "falsch" };
  for (const [n, q] of Object.entries(raum)) assert.equal(raumBei(ortBei(Z[n]).x, ortBei(Z[n]).z)?.name, q, n);
  const f = ortBei(Z.finale);
  assert.ok(Math.abs(f.y - GEISTER.boden) < 1e-6 && Math.abs(f.x - GEISTER.tuerB.x) < 0.01 && f.z < GEISTER.haus.z1 && f.z > GEISTER.haus.z1 - 1.5);
  // gut drei Minuten, die erste halbe Minute ohne Schreck (Aufbau)
  assert.ok(fahrplan().dauer > 170 && Z.sacken > 15);
});

test("Kulissen: Fenster, Spiegel, Röhre, Quetschwände und Tür liegen in ihren Räumen; der Wagen passt durch", () => {
  const R = Object.fromEntries(RAEUME.map((q) => [q.name, q]));
  for (const f of KULISSE.fenster) assert.ok(f.z - f.breit / 2 > R.fenster.z0 + 0.2 && f.z + f.breit / 2 < R.fenster.z1 - 0.2 && f.oben < R.fenster.h);
  for (const s of KULISSE.spiegel) assert.ok(s.x - s.breit / 2 > R.spiegel.x0 + 0.2 && s.x + s.breit / 2 < R.spiegel.x1 - 0.2 && s.oben < R.spiegel.h);
  const W = KULISSE.wirbel;
  assert.ok(W.x0 > R.wirbel.x0 && W.x1 < R.wirbel.x1 && W.y + W.r < R.wirbel.h - 0.2 && W.z - W.r > R.wirbel.z0);
  // in der Röhre: Wagen (1,56 m breit) und Köpfe (bis 1,8 m) weit innerhalb; die Brücke liegt über dem Rand der Röhre
  assert.ok(Math.hypot(0.78, 1.8 - W.y) < W.r - 0.5 && Math.hypot(0.78, W.y) < W.r);
  assert.ok(W.y - Math.sqrt(W.r ** 2 - (W.bruecke / 2) ** 2) < 0);
  // Quetschwände: eng, aber mit Luft zum Wagen; nur dort, wo der Wagen gerade fährt
  assert.ok(KULISSE.quetsch.eng - 0.78 > 0.2 && KULISSE.quetsch.z0 > R.quetsch.z0 && KULISSE.quetsch.z1 < R.quetsch.z1);
  const T = KULISSE.tuer;
  assert.ok(Math.abs(T.x - R.falsch.x0) < 1e-9 && T.z - T.breit / 2 > R.falsch.z0 && T.z + T.breit / 2 < R.falsch.z1);
});

test("Lights Out bleibt draußen: keine Datei, kein Klang und kein Modell daraus (Runde 73)", async () => {
  const fs = await import("node:fs");
  for (const f of ["../geisterbahn.js", "../geisterKlang.js", "../scene/geisterbahn3d.js", "../scene/geisterSchreck3d.js"]) {
    const s = fs.readFileSync(new URL(f, import.meta.url), "utf8");
    assert.ok(!/lights-?out/i.test(s), f);
  }
});

test("Sitze: nebeneinander, Blick in Fahrtrichtung samt Drehung des Wagens", () => {
  const o = { x: 10, y: 0, z: 5, r: 0.4, dreh: -0.3 };
  const a = sitzOrt(o, 0);
  const b = sitzOrt(o, 1);
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 0.68) < 1e-9);
  assert.ok(Math.abs(a.r - 0.1) < 1e-12);
  assert.equal(a.y, WAGEN_MASS.bank);
  // Platz 0 links: vom Blick aus gesehen liegt Platz 1 rechts, also bei (−cos r, sin r)
  const rechts = [-Math.cos(a.r), Math.sin(a.r)];
  assert.ok((b.x - a.x) * rechts[0] + (b.z - a.z) * rechts[1] > 0.67);
});

test("Hindernisse: Haus, Gleis vor dem Haus und Kasse; der Stand an der Kasse ist frei", () => {
  const frei = (x, z) => !GEISTER_HINDERNISSE.rechtecke.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
  assert.ok(frei(GEISTER.kasse.stand.x, GEISTER.kasse.stand.z));
  assert.ok(frei(GEISTER.aus.x, GEISTER.aus.z) && frei(GEISTER.aus.x + 0.9, GEISTER.aus.z));
  assert.ok(!frei(18, -52) && !frei(18, -56) && !frei(13.6, -49.6));
});

test("Klang: alle Geräusche fallen in die Fahrt, der Herzschlag steigt vor jedem Schreck und bleibt leise; eigener Regler", async () => {
  const { angstBei, klangZeiten } = await import("../geisterKlang.js");
  const { TON_GRUPPEN, tonKarte } = await import("../toene.js");
  const P = fahrplan();
  const Z = schreckZeiten();
  const t = klangZeiten();
  assert.ok(t.length > 40, String(t.length));
  for (let i = 0; i < t.length; i += 1) {
    assert.ok(t[i] >= 0 && t[i] < P.dauer, `${t[i]}`);
    if (i) assert.ok(t[i] >= t[i - 1]);
  }
  // jeder Schreck hat genau zu seiner Zeit einen Klang
  for (const [n, z] of Object.entries(Z)) assert.ok(t.some((x) => Math.abs(x - z) < 0.06), n);
  // Herzschlag nur in den Halten (Runde 73): in den stillen und am falschen Ausgang; vor Schrecks im Rollen nie
  for (const [a, b] of Object.values(stilleHalte())) assert.ok(angstBei((a + b) / 2) > 0.15);
  assert.ok(angstBei(Z.falsch - 0.3) > angstBei(Z.falsch - 3) && angstBei(Z.falsch - 3) > 0.1);
  for (const n of ["fensterGeist", "spiegelGeist", "spinne", "fledermaus", "sense", "finale"]) assert.equal(angstBei(Z[n] - 1), 0, n);
  for (let x = 0; x < P.dauer; x += 0.25) assert.ok(angstBei(x) <= 0.5 + 1e-9);
  assert.equal(angstBei(5), 0, "am Anfang kein Herzschlag");
  assert.equal(TON_GRUPPEN.find((g) => g.id === "geister")?.name, "Geisterbahn");
  assert.equal(tonKarte({ geister: 40 }).geisterbahn, 0.4);
});
